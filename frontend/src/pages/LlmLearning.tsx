import { useEffect, useRef, useState } from 'react';
import {
  Card,
  Col,
  Row,
  Input,
  Button,
  Tag,
  Timeline,
  Typography,
  Space,
  Alert,
  Spin,
  Empty,
  Divider,
} from 'antd';
import {
  RobotOutlined,
  SendOutlined,
  ToolOutlined,
  ApiOutlined,
  CheckCircleOutlined,
  UserOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { llmDemoApi } from '@/api/llmDemo';
import type { ChatMessage, LlmDemoStep, ToolDefinition } from '@/types/llmDemo';

const { TextArea } = Input;
const { Text, Paragraph } = Typography;

const PRESET_QUESTIONS = [
  '我有多少份简历？',
  '有多少份分析报告？',
  '告诉我简历总数和已完成的分析报告数量',
];

const TOOL_LABELS: Record<string, string> = {
  get_resume_count: '获取简历数量',
  get_analysis_report_count: '获取分析报告数量',
};

function buildTimelineItems(steps: LlmDemoStep[]) {
  const chainSteps = steps.filter((s) => s.type !== 'assistant');

  return chainSteps.map((step, index) => {
    if (step.type === 'tool_call') {
      return {
        key: `call-${index}`,
        color: 'blue' as const,
        dot: <ToolOutlined />,
        children: (
          <div className="llm-demo-timeline-item">
            <Text strong>
              第 {chainSteps.filter((s, i) => i <= index && s.type === 'tool_call').length} 步：调用工具
            </Text>
            <Tag color="blue" style={{ marginLeft: 8 }}>
              {TOOL_LABELS[step.toolName || ''] || step.toolName}
            </Tag>
            <div style={{ marginTop: 8 }}>
              <Text type="secondary">工具名：</Text>
              <Text code>{step.toolName}</Text>
            </div>
            <div style={{ marginTop: 4 }}>
              <Text type="secondary">传入参数：</Text>
              <pre className="llm-demo-code">{JSON.stringify(step.toolArgs || {}, null, 2)}</pre>
            </div>
          </div>
        ),
      };
    }

    return {
      key: `result-${index}`,
      color: 'green' as const,
      dot: <CheckCircleOutlined />,
      children: (
        <div className="llm-demo-timeline-item">
          <Text strong>工具返回结果</Text>
          <Tag color="green" style={{ marginLeft: 8 }}>
            {TOOL_LABELS[step.toolName || ''] || step.toolName}
          </Tag>
          <pre className="llm-demo-code">{step.content}</pre>
        </div>
      ),
    };
  });
}

function MessageBubble({ msg }: { msg: ChatMessage }) {
  const isUser = msg.role === 'user';
  const toolCallsCount = msg.toolCallsCount ?? 0;
  const chainSteps = msg.steps?.filter((s) => s.type !== 'assistant') ?? [];
  const timelineItems = buildTimelineItems(msg.steps ?? []);

  return (
    <div className={`llm-demo-message ${isUser ? 'llm-demo-message--user' : 'llm-demo-message--assistant'}`}>
      <div className="llm-demo-message__avatar">
        {isUser ? <UserOutlined /> : <RobotOutlined />}
      </div>
      <div className="llm-demo-message__body">
        {!isUser && (
          <Card
            size="small"
            className="llm-demo-steps-card"
            title={
              <Space>
                <ApiOutlined />
                <span>完整调用链路</span>
                {toolCallsCount > 0 && (
                  <Tag color="processing">{toolCallsCount} 次工具调用</Tag>
                )}
              </Space>
            }
          >
            {chainSteps.length > 0 ? (
              <>
                <div className="llm-demo-flow-hint">
                  <Text type="secondary">用户提问</Text>
                  <ArrowRightOutlined />
                  <Text type="secondary">大模型决策</Text>
                  <ArrowRightOutlined />
                  <Text type="secondary">调用工具</Text>
                  <ArrowRightOutlined />
                  <Text type="secondary">获取数据</Text>
                  <ArrowRightOutlined />
                  <Text type="secondary">生成回答</Text>
                </div>
                <Timeline items={timelineItems} />
              </>
            ) : (
              <Alert
                type="warning"
                showIcon
                message="本次未触发工具调用"
                description="大模型直接生成了回答，没有调用任何 API 工具。请尝试询问简历数量或分析报告数量。"
              />
            )}
          </Card>
        )}

        {!isUser && chainSteps.length > 0 && (
          <Divider style={{ margin: '12px 0' }}>
            <Text type="secondary" style={{ fontSize: 12 }}>最终回答</Text>
          </Divider>
        )}

        <div className="llm-demo-message__content">{msg.content}</div>
      </div>
    </div>
  );
}

export default function LlmLearningPage() {
  const [tools, setTools] = useState<ToolDefinition[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    llmDemoApi.tools().then((res) => setTools(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleSend = async (text?: string) => {
    const question = (text || input).trim();
    if (!question || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: question }]);
    setLoading(true);

    try {
      const res = await llmDemoApi.chat(question);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.data.answer,
          steps: res.data.steps,
          toolCallsCount: res.data.toolCallsCount,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err instanceof Error ? err.message : '请求失败，请稍后重试',
          steps: [],
          toolCallsCount: 0,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <h2>大模型工具调用学习</h2>
        <p>体验大语言模型如何通过 Function Calling 调用多个 API 工具获取数据</p>
      </div>

      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 24 }}
        message="什么是工具调用（Tool Calling）？"
        description={
          <span>
            大模型本身无法直接访问数据库或 API。通过<strong>工具调用</strong>机制，
            模型可以决定何时调用预定义的工具（函数），由后端执行后将结果返回给模型，
            模型再基于真实数据生成回答。下方演示中，模型会根据你的问题自动选择调用
            「获取简历数量」和「获取分析报告数量」工具。
          </span>
        }
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card className="neu-card" title={<Space><ToolOutlined />可用工具</Space>}>
            {tools.length === 0 ? (
              <Spin size="small" />
            ) : (
              tools.map((tool) => (
                <Card
                  key={tool.name}
                  size="small"
                  style={{ marginBottom: 12 }}
                  title={
                    <Tag color="blue">{TOOL_LABELS[tool.name] || tool.name}</Tag>
                  }
                >
                  <Text type="secondary" style={{ fontSize: 13 }}>
                    {tool.description}
                  </Text>
                  <div style={{ marginTop: 8 }}>
                    <Text code style={{ fontSize: 12 }}>{tool.name}</Text>
                  </div>
                </Card>
              ))
            )}

            <div style={{ marginTop: 16 }}>
              <Text type="secondary" style={{ fontSize: 13 }}>试试这些问题：</Text>
              <div style={{ marginTop: 8, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {PRESET_QUESTIONS.map((q) => (
                  <Button key={q} size="small" block onClick={() => handleSend(q)} disabled={loading}>
                    {q}
                  </Button>
                ))}
              </div>
            </div>
          </Card>
        </Col>

        <Col xs={24} lg={16}>
          <Card
            className="neu-card llm-demo-chat-card"
            title={<Space><RobotOutlined />对话演示</Space>}
          >
            <div className="llm-demo-chat-area">
              {messages.length === 0 && !loading && (
                <Empty
                  description="输入问题，观察大模型如何调用工具"
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              )}

              {messages.map((msg, i) => (
                <MessageBubble key={i} msg={msg} />
              ))}

              {loading && (
                <div className="llm-demo-message llm-demo-message--assistant">
                  <div className="llm-demo-message__avatar">
                    <RobotOutlined />
                  </div>
                  <div className="llm-demo-message__body">
                    <Card size="small" className="llm-demo-steps-card">
                      <Spin size="small" />{' '}
                      <Text type="secondary">大模型正在思考并调用工具...</Text>
                    </Card>
                  </div>
                </div>
              )}

              <div ref={chatEndRef} />
            </div>

            <div className="llm-demo-input-area">
              <TextArea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="例如：我有多少份简历和分析报告？"
                autoSize={{ minRows: 2, maxRows: 4 }}
                onPressEnter={(e) => {
                  if (!e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                disabled={loading}
              />
              <Button
                type="primary"
                icon={<SendOutlined />}
                onClick={() => handleSend()}
                loading={loading}
                disabled={!input.trim()}
                style={{ marginTop: 8 }}
              >
                发送
              </Button>
            </div>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
