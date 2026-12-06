import { Button, Card, Col, Result, Row, Tag, Typography } from 'antd';
import { useNavigate } from 'react-router-dom';
import { RocketOutlined, DashboardOutlined } from '@ant-design/icons';

const { Paragraph, Text } = Typography;

const About = () => {
  const navigate = useNavigate();
  return (
    <Card style={{ borderRadius: 14 }}>
      <Result
        icon={<RocketOutlined style={{ color: '#4F46E5' }} />}
        title="NexaFlow ERP & CRM"
        subTitle="Unified Revenue Operations, Lead-to-Cash Pipeline, Invoicing & Stock Intelligence"
        extra={
          <Button type="primary" icon={<DashboardOutlined />} onClick={() => navigate('/')}>
            Go to Command Dashboard
          </Button>
        }
      />
      <Row gutter={[16, 16]} style={{ maxWidth: 820, margin: '0 auto' }}>
        <Col xs={24} md={8}>
          <Card size="small" title="Revenue & Cashflow">
            <Paragraph type="secondary" style={{ marginBottom: 8 }}>
              Track monthly invoiced revenue, collections efficiency, and aging overdue receivables.
            </Paragraph>
            <Tag color="indigo">Real-Time Analytics</Tag>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="Lead-to-Cash Funnel">
            <Paragraph type="secondary" style={{ marginBottom: 8 }}>
              Convert qualified CRM leads into proposals and one-click invoices without re-entry.
            </Paragraph>
            <Tag color="cyan">Quote → Invoice</Tag>
          </Card>
        </Col>
        <Col xs={24} md={8}>
          <Card size="small" title="Inventory Radar">
            <Paragraph type="secondary" style={{ marginBottom: 8 }}>
              Monitor stock valuation, reserved units, and automated low-stock alerts.
            </Paragraph>
            <Tag color="green">Stock Alerts</Tag>
          </Card>
        </Col>
      </Row>
      <div style={{ textAlign: 'center', marginTop: 20 }}>
        <Text type="secondary">NexaFlow ERP/CRM v4.1.0 • Built with React, Ant Design, Node.js &amp; MongoDB</Text>
      </div>
    </Card>
  );
};

export default About;
