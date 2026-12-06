const useAppSettings = () => {
  let settings: Record<string, string> = {};
  settings['nexaflow_app_email'] = 'noreply@nexaflow.app';
  settings['nexaflow_base_url'] = 'http://localhost:3000';
  return settings;
};

module.exports = useAppSettings;

export {};
