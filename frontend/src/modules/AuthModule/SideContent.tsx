import { Layout, Typography } from 'antd';
import logo from '@/style/images/nexaflow-crm-erp.svg';

const { Content } = Layout;
const { Title, Text } = Typography;

export default function SideContent() {
  return (
    <Content
      style={{
        padding: '150px 30px 30px',
        width: '100%',
        maxWidth: '450px',
        margin: '0 auto',
      }}
      className="sideContent"
    >
      <div style={{ width: '100%' }}>
        <img
          src={logo}
          alt="NexaFlow ERP CRM"
          style={{ margin: '0 0 40px', display: 'block' }}
          height={56}
          width={240}
        />

        <Title level={1} style={{ fontSize: 28, color: '#1E1B4B' }}>
          NexaFlow ERP & CRM Suite
        </Title>
        <Text style={{ color: '#475569', fontSize: 15 }}>
          Unified Revenue Command, Quote-to-Cash Pipeline, Customer Intelligence &amp; Real-Time Inventory Operations.
        </Text>

        <div className="space20"></div>
      </div>
    </Content>
  );
}
