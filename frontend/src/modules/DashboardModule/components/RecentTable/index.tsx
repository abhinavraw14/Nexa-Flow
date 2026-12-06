import { useCallback, useEffect, useState } from 'react';
import { Dropdown, Table } from 'antd';

import { request } from '@/request';

import {
  EllipsisOutlined,
  EyeOutlined,
  EditOutlined,
  FilePdfOutlined,
  SwapOutlined,
} from '@ant-design/icons';
import { useDispatch } from 'react-redux';
import { erp } from '@/redux/erp/actions';
import useLanguage from '@/locale/useLanguage';
import { useNavigate } from 'react-router-dom';
import { DOWNLOAD_BASE_URL } from '@/config/serverApiConfig';

export default function RecentTable({ entity, dataTableColumns, onConverted, refreshToken }: any) {
  const translate = useLanguage();
  const navigate = useNavigate();
  const dispatch: any = useDispatch();

  const [rows, setRows] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const loadRows = useCallback(async () => {
    setIsLoading(true);
    try {
      const res: any = await request.list({ entity, options: { page: 1, items: 5 } });
      if (res?.success && Array.isArray(res?.result)) {
        setRows(res.result.slice(0, 5));
      } else {
        setRows([]);
      }
    } finally {
      setIsLoading(false);
    }
  }, [entity]);

  useEffect(() => {
    loadRows();
  }, [loadRows, refreshToken]);

  const items: any[] = [
    {
      label: translate('Show'),
      key: 'read',
      icon: <EyeOutlined />,
    },
    {
      label: translate('Edit'),
      key: 'edit',
      icon: <EditOutlined />,
    },
    ...(entity === 'quote'
      ? [
          {
            label: 'Convert to Invoice',
            key: 'convert',
            icon: <SwapOutlined />,
          },
        ]
      : []),
    {
      label: translate('Download'),
      key: 'download',
      icon: <FilePdfOutlined />,
    },
  ];

  const handleRead = (record: any) => {
    dispatch(erp.currentItem({ data: record }));
    navigate(`/${entity}/read/${record._id}`);
  };
  const handleEdit = (record: any) => {
    dispatch(erp.currentAction({ actionType: 'update', data: record }));
    navigate(`/${entity}/update/${record._id}`);
  };
  const handleDownload = (record: any) => {
    window.open(`${DOWNLOAD_BASE_URL}${entity}/${entity}-${record._id}.pdf`, '_blank');
  };
  const handleConvert = async (record: any) => {
    const res = await request.convert({ entity: 'quote', id: record._id });
    if (res?.success && res?.result && (res.result as { _id?: string })._id) {
      if (onConverted) onConverted();
      navigate(`/invoice/read/${(res.result as { _id: string })._id}`);
    }
  };

  const columnsWithActions = [
    ...dataTableColumns,
    {
      title: '',
      key: 'action',
      render: (_: any, record: any) => (
        <Dropdown
          menu={{
            items,
            onClick: ({ key }: any) => {
              switch (key) {
                case 'read':
                  handleRead(record);
                  break;
                case 'edit':
                  handleEdit(record);
                  break;
                case 'convert':
                  handleConvert(record);
                  break;
                case 'download':
                  handleDownload(record);
                  break;
                default:
                  break;
              }
            },
          }}
          trigger={['click']}
        >
          <EllipsisOutlined
            style={{ cursor: 'pointer', fontSize: '20px' }}
            onClick={(e: any) => e.preventDefault()}
          />
        </Dropdown>
      ),
    },
  ];

  return (
    <Table
      columns={columnsWithActions}
      rowKey={(item: any) => item._id}
      dataSource={rows}
      pagination={false}
      loading={isLoading}
      size="small"
      scroll={{ x: true }}
    />
  );
}
