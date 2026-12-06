import type { AppSettings } from '@shared/settings';

const useDate = ({ settings }: { settings: AppSettings }): { dateFormat: string | undefined } => {
  const { nexaflow_app_date_format, idurar_app_date_format } = settings;

  const dateFormat =
    typeof nexaflow_app_date_format === 'string'
      ? nexaflow_app_date_format
      : typeof idurar_app_date_format === 'string'
        ? idurar_app_date_format
        : undefined;

  return {
    dateFormat,
  };
};

module.exports = useDate;

export {};
