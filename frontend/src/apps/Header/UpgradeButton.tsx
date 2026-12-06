import { Button, Dropdown, Space } from 'antd';
import {
  PlusOutlined,
  FileTextOutlined,
  FileDoneOutlined,
  UserAddOutlined,
  FunnelPlotOutlined,
  ShoppingOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';

export default function QuickCreateButton() {
  const navigate = useNavigate();

  const items = [
    {
      key: 'invoice',
      icon: <FileTextOutlined />,
      label: 'New Invoice',
      onClick: () => navigate('/invoice/create'),
    },
    {
      key: 'quote',
      icon: <FileDoneOutlined />,
      label: 'New Quote',
      onClick: () => navigate('/quote/create'),
    },
    {
      type: 'divider' as const,
    },
    {
      key: 'customer',
      icon: <UserAddOutlined />,
      label: 'Add Customer',
      onClick: () => navigate('/customer'),
    },
    {
      key: 'lead',
      icon: <FunnelPlotOutlined />,
      label: 'Add Lead',
      onClick: () => navigate('/lead'),
    },
    {
      key: 'product',
      icon: <ShoppingOutlined />,
      label: 'Add Product',
      onClick: () => navigate('/product'),
    },
  ];

  return (
    <Dropdown menu={{ items }} trigger={['click']} placement="bottomRight">
      <Button
        type="primary"
        icon={<ThunderboltOutlined />}
        style={{
          marginTop: '4px',
          background: 'linear-gradient(135deg, #4F46E5 0%, #06B6D4 100%)',
          border: 'none',
          borderRadius: 8,
          fontWeight: 600,
          boxShadow: '0 4px 12px rgba(79, 70, 229, 0.25)',
        }}
      >
        <Space size={4}>
          <span>Quick Create</span>
          <PlusOutlined style={{ fontSize: 11 }} />
        </Space>
      </Button>
    </Dropdown>
  );
}

