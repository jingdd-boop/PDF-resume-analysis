import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { ConfigProvider, App as AntApp, Spin } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { router } from '@/router';
import { useAuthStore } from '@/store/authStore';

const neuTheme = {
  token: {
    colorPrimary: '#5b7cfa',
    colorBgContainer: '#f5f7fb',
    colorBgLayout: '#f5f7fb',
    colorBgElevated: '#f5f7fb',
    colorText: '#2d3748',
    colorTextSecondary: '#8a96a8',
    colorBorder: '#e4eaf2',
    borderRadius: 14,
    borderRadiusLG: 20,
    controlHeight: 40,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  },
  components: {
    Layout: {
      bodyBg: '#f5f7fb',
      headerBg: '#f5f7fb',
      siderBg: '#f5f7fb',
      footerBg: 'transparent',
    },
    Menu: {
      itemBg: 'transparent',
      itemSelectedBg: '#f5f7fb',
      itemSelectedColor: '#5b7cfa',
      itemColor: '#8a96a8',
      itemHoverColor: '#2d3748',
      itemHoverBg: '#f5f7fb',
    },
    Card: {
      colorBgContainer: '#f5f7fb',
      boxShadowTertiary: 'none',
    },
    Table: {
      colorBgContainer: '#f5f7fb',
      headerBg: '#f5f7fb',
      rowHoverBg: '#ffffff',
    },
    Button: {
      primaryShadow: 'none',
      defaultShadow: 'none',
    },
    Input: {
      colorBgContainer: '#f5f7fb',
      activeShadow: '0 0 0 2px rgba(91, 124, 250, 0.25)',
    },
  },
};

function AppBootstrap() {
  const { initAuth, initialized } = useAuthStore();

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  if (!initialized) {
    return (
      <div className="neu-loading">
        <Spin size="large" tip="加载中..." />
      </div>
    );
  }

  return <RouterProvider router={router} />;
}

export default function App() {
  return (
    <ConfigProvider locale={zhCN} theme={neuTheme}>
      <AntApp>
        <AppBootstrap />
      </AntApp>
    </ConfigProvider>
  );
}
