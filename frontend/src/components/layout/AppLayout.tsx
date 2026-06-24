import { Layout, Menu, Dropdown, Avatar, Space, Typography } from 'antd';
import {
  DashboardOutlined,
  UploadOutlined,
  HistoryOutlined,
  UserOutlined,
  LogoutOutlined,
  FileTextOutlined,
  ExperimentOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';

const { Header, Sider, Content, Footer } = Layout;
const { Text } = Typography;

const menuItems = [
  { key: '/', icon: <DashboardOutlined />, label: '首页' },
  { key: '/upload', icon: <UploadOutlined />, label: '上传简历' },
  { key: '/history', icon: <HistoryOutlined />, label: '历史记录' },
  { key: '/llm-learning', icon: <ExperimentOutlined />, label: 'LLM 学习' },
  { key: '/profile', icon: <UserOutlined />, label: '个人中心' },
];

export default function AppLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuthStore();

  const selectedKey =
    menuItems.find((item) =>
      item.key === '/' ? location.pathname === '/' : location.pathname.startsWith(item.key)
    )?.key || '/';

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人中心',
      onClick: () => navigate('/profile'),
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: async () => {
        await logout();
        navigate('/login');
      },
    },
  ];

  return (
    <Layout className="app-layout">
      <Sider breakpoint="lg" collapsedWidth={64} className="app-sider">
        <div className="app-sider__brand">
          <FileTextOutlined />
          <span>简历分析</span>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>

      <Layout>
        <Header className="app-header">
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <Space style={{ cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} src={user?.avatar_url || undefined} />
              <Text>{user?.nickname || user?.email}</Text>
            </Space>
          </Dropdown>
        </Header>

        <Content className="app-content">
          <div className="app-content__inner">
            <Outlet />
          </div>
        </Content>

        <Footer className="app-footer">
          简历智能分析平台 ©{new Date().getFullYear()}
        </Footer>
      </Layout>
    </Layout>
  );
}
