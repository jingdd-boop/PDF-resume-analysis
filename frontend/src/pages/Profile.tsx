import { useEffect } from 'react';
import { Button, Form, Input, message, Descriptions } from 'antd';
import { useAuthStore } from '@/store/authStore';

interface ProfileForm {
  nickname: string;
  avatar_url?: string;
}

export default function ProfilePage() {
  const { user, fetchProfile, updateProfile } = useAuthStore();
  const [form] = Form.useForm<ProfileForm>();

  useEffect(() => {
    fetchProfile().catch((error) => {
      message.error(error instanceof Error ? error.message : '获取用户信息失败');
    });
  }, [fetchProfile]);

  useEffect(() => {
    if (user) {
      form.setFieldsValue({
        nickname: user.nickname,
        avatar_url: user.avatar_url || '',
      });
    }
  }, [user, form]);

  const onFinish = async (values: ProfileForm) => {
    try {
      await updateProfile({
        nickname: values.nickname,
        avatar_url: values.avatar_url || undefined,
      });
      message.success('保存成功');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '保存失败');
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>个人中心</h2>
        <p>管理您的账号信息</p>
      </div>

      <Descriptions bordered column={1} className="neu-descriptions" style={{ marginBottom: 24, maxWidth: 600 }}>
        <Descriptions.Item label="邮箱">{user?.email}</Descriptions.Item>
        <Descriptions.Item label="角色">{user?.role === 'admin' ? '管理员' : '普通用户'}</Descriptions.Item>
        <Descriptions.Item label="注册时间">{user?.created_at}</Descriptions.Item>
      </Descriptions>

      <Form
        form={form}
        layout="vertical"
        onFinish={onFinish}
        style={{ maxWidth: 480 }}
      >
        <Form.Item
          name="nickname"
          label="昵称"
          rules={[{ required: true, message: '请输入昵称' }]}
        >
          <Input placeholder="请输入昵称" />
        </Form.Item>

        <Form.Item name="avatar_url" label="头像 URL">
          <Input placeholder="选填，头像图片地址" />
        </Form.Item>

        <Form.Item>
          <Button type="primary" htmlType="submit">
            保存修改
          </Button>
        </Form.Item>
      </Form>
    </div>
  );
}
