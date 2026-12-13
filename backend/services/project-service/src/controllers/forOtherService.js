import { getProjectById, getProjectNotificationSettingsById, getProjectRoutingByDomain } from "../services/forOtherService.js";

export const getProjectRoutingByDomainController = async (req, res) => {
    const domain = req.params.domain.toLowerCase();
    if (domain.length > 253 || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(domain)) {
        return res.status(400).json({ message: 'Invalid domain' });
    }

    try {
        const route = await getProjectRoutingByDomain(domain);
        if (!route) return res.status(404).json({ message: 'Domain not configured' });
        return res.json(route);
    } catch (error) {
        console.error('Project routing lookup failed:', error);
        return res.status(500).json({ message: 'Internal server error' });
    }
};


export const getProjectByIdController = async (req, res) => {
    try {
        const { projectId } = req.params;
        const project = await getProjectById(projectId);
        if (!project) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.json(project);
    } catch (error) {
        res.status(500).json({ message: 'Internal server error' });
    }
}

export const getProjectNotificationSettingsByProjectId = async (req, res) => {
    try {

        const { projectId } = req.params;
        const projectNotificationSettings = await getProjectNotificationSettingsById(projectId);
        if (!projectNotificationSettings) {
            return res.status(404).json({ message: 'Project not found' });
        }
        res.json(projectNotificationSettings);

    } catch (error) {
        res.status(500).json({
            message: "Internal Server Error"
        })
    }
}
