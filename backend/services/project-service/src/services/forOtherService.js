import { Project } from "../models/project.model.js";

const PLATFORM_DOMAIN_SUFFIX = '.deployhub.online';

export const getProjectRoutingByDomain = async (domain) => {
    const filter = {
        isMicroservice: { $ne: true },
        status: { $ne: 'deleted' },
        assignedPort: { $gte: 1, $lte: 65535 },
    };
    const fields = '_id assignedPort plan';
    let project;

    if (domain.endsWith(PLATFORM_DOMAIN_SUFFIX)) {
        const subdomain = domain.slice(0, -PLATFORM_DOMAIN_SUFFIX.length);
        project = await Project.findOne({ ...filter, subdomain }).select(fields).lean();
    }
    if (!project) {
        project = await Project.findOne({ ...filter, customDomains: domain }).select(fields).lean();
    }
    if (!project || !Number.isInteger(project.assignedPort)) return null;

    return {
        projectId: project._id.toString(),
        port: project.assignedPort,
        plan: project.plan || 'free',
    };
};

export const getProjectById = async (projectId) => {

    return await Project.findById(projectId);

}

export const getProjectNotificationSettingsById = async (projectId) => {
    return await Project.findById(projectId).select("notifications").lean()
}
