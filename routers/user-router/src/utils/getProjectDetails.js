const CACHE_TTL_SECONDS = 30;
const DOMAIN_PATTERN = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normalizeRoutingDomain(host) {
    const domain = host?.toLowerCase().replace(/^\\+/, '').replace(/:\d+$/, '').replace(/\.$/, '');
    return domain && domain.length <= 253 && DOMAIN_PATTERN.test(domain) ? domain : null;
}

function isProjectRoute(route) {
    return typeof route?.projectId === 'string' && route.projectId.length > 0 &&
        Number.isInteger(route.port) && route.port >= 1 && route.port <= 65535;
}

export function createProjectRouteResolver(redis, env) {
    const { PROJECT_SERVICE_URL, INTERNAL_SECRET, INTERNAL_SERVICE_TALKING_SECRET } = env;
    if (!PROJECT_SERVICE_URL || !INTERNAL_SECRET || !INTERNAL_SERVICE_TALKING_SECRET) {
        throw new Error('Project routing requires PROJECT_SERVICE_URL, INTERNAL_SECRET and INTERNAL_SERVICE_TALKING_SECRET');
    }

    const serviceUrl = new URL(PROJECT_SERVICE_URL);
    if (!['http:', 'https:'].includes(serviceUrl.protocol)) {
        throw new Error('PROJECT_SERVICE_URL must use HTTP or HTTPS');
    }
    serviceUrl.pathname = `${serviceUrl.pathname.replace(/\/+$/, '')}/for-other-service/routing/`;
    serviceUrl.search = '';
    serviceUrl.hash = '';
    const pendingLookups = new Map();

    async function loadProjectRoute(domain) {
        const key = `deployhub:user-router:route:${domain}`;
        try {
            const cached = JSON.parse(await redis.get(key));
            if (isProjectRoute(cached)) return cached;
        } catch (error) {
            console.warn('Project routing cache read failed:', error.message);
        }

        const response = await fetch(new URL(encodeURIComponent(domain), serviceUrl), {
            headers: {
                'x-internal-secret': INTERNAL_SECRET,
                'x-microservice-secret': INTERNAL_SERVICE_TALKING_SECRET,
            },
            redirect: 'error',
            signal: AbortSignal.timeout(3000),
        });
        if (response.status === 404) return null;
        if (!response.ok) throw new Error(`Project routing lookup returned HTTP ${response.status}`);

        const route = await response.json();
        if (!isProjectRoute(route)) throw new Error('Project service returned invalid routing data');

        try {
            await redis.set(key, JSON.stringify(route), 'EX', CACHE_TTL_SECONDS);
        } catch (error) {
            console.warn('Project routing cache write failed:', error.message);
        }
        return route;
    }

    return function resolveProjectRoute(domain) {
        let lookup = pendingLookups.get(domain);
        if (!lookup) {
            lookup = loadProjectRoute(domain).finally(() => pendingLookups.delete(domain));
            pendingLookups.set(domain, lookup);
        }
        return lookup;
    };
}
