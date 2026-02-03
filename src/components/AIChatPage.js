import React, { useState, useEffect, useRef } from 'react';
import { Card, Input, Button, Typography, Space, message, Tag, Select } from 'antd';
import { SendOutlined, SettingOutlined, RobotOutlined, UserOutlined, ClearOutlined, ExpandAltOutlined, CompressOutlined } from '@ant-design/icons';
import { useApp } from '../context/AppContext';
import { getScheduleForDebt } from '../utils/schedules';
import { streamChat, buildDebtsContext } from '../utils/aiApi';
import { AI_API_KEY_STORAGE, AI_CHAT_STORAGE, AI_MODEL_STORAGE, AI_MODELS, AI_DEFAULT_MODEL } from '../constants/ai';

const { TextArea } = Input;
const { Text } = Typography;

function loadApiKey() {
  try {
    return localStorage.getItem(AI_API_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

function loadChat() {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE);
    if (!raw) return [];
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

function saveChat(messages) {
  try {
    localStorage.setItem(AI_CHAT_STORAGE, JSON.stringify(messages));
  } catch (_) {}
}

function loadModel() {
  try {
    const saved = localStorage.getItem(AI_MODEL_STORAGE);
    if (saved && AI_MODELS.some((m) => m.id === saved)) return saved;
  } catch (_) {}
  return AI_DEFAULT_MODEL;
}

function saveModel(modelId) {
  try {
    localStorage.setItem(AI_MODEL_STORAGE, modelId);
  } catch (_) {}
}

export default function AIChatPage() {
  const { debts } = useApp();
  const [apiKey, setApiKey] = useState('');
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streamingContent, setStreamingContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedModel, setSelectedModel] = useState(AI_DEFAULT_MODEL);
  const [expandedInput, setExpandedInput] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    setApiKey(loadApiKey());
    setApiKeyInput(loadApiKey() ? '••••••••••••••••' : '');
    setMessages(loadChat());
    setSelectedModel(loadModel());
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, streamingContent]);

  const saveKey = () => {
    const key = apiKeyInput.trim();
    if (!key) {
      message.warning('Введите API ключ');
      return;
    }
    if (key === '••••••••••••••••') {
      message.info('Ключ уже сохранён');
      return;
    }
    try {
      localStorage.setItem(AI_API_KEY_STORAGE, key);
      setApiKey(key);
      setApiKeyInput('••••••••••••••••');
      message.success('Ключ сохранён');
    } catch {
      message.error('Не удалось сохранить ключ');
    }
  };

  const clearChat = () => {
    setMessages([]);
    saveChat([]);
    setStreamingContent('');
    message.success('Чат очищен');
  };

  const getApiKey = () => apiKey || loadApiKey();

  const sendMessage = async () => {
    const text = input.trim();
    if (!text) return;
    const key = getApiKey();
    if (!key) {
      message.warning('Сначала сохраните API ключ в настройках');
      return;
    }

    const userMessage = { role: 'user', content: text };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput('');
    setLoading(true);
    setStreamingContent('');

    const systemContext = buildDebtsContext(debts, getScheduleForDebt);
    const apiMessages = newMessages.map((m) => ({ role: m.role, content: m.content }));

    const modelId = selectedModel || loadModel();
    try {
      let fullContent = '';
      await streamChat({
        apiKey: key,
        model: modelId,
        messages: apiMessages,
        systemContext,
        onChunk: (chunk) => {
          fullContent += chunk;
          setStreamingContent(fullContent);
        },
      });
      const assistantMessage = { role: 'assistant', content: fullContent };
      const updated = [...newMessages, assistantMessage];
      setMessages(updated);
      saveChat(updated);
      setStreamingContent('');
    } catch (err) {
      message.error(err.message || 'Ошибка запроса к ИИ');
      setMessages(newMessages);
      setStreamingContent('');
    } finally {
      setLoading(false);
    }
  };

  if (!getApiKey()) {
    return (
      <Card title="Чат с ИИ" extra={<Space><SettingOutlined /> Настройки</Space>}>
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <Text type="secondary">
            Чтобы пользоваться чатом с ИИ, нужен API ключ AITUNNEL. Ключ хранится только на вашем устройстве (localStorage).
          </Text>
          <Space.Compact style={{ width: '100%', maxWidth: 480 }}>
            <Input.Password
              placeholder="sk-aitunnel-..."
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              onPressEnter={saveKey}
            />
            <Button type="primary" onClick={saveKey}>
              Сохранить ключ
            </Button>
          </Space.Compact>
        </Space>
      </Card>
    );
  }

  const modelOptions = AI_MODELS.map((m) => ({
    value: m.id,
    label: `${m.id} · ${m.input} / ${m.output} ₽`,
  }));

  return (
    <Card
      title={
        <Space>
          <RobotOutlined />
          <span>Чат с ИИ</span>
          <Tag color="blue">долги в контексте</Tag>
        </Space>
      }
      extra={
        <Space wrap>
          <Select
            value={selectedModel}
            onChange={(v) => { setSelectedModel(v); saveModel(v); }}
            options={modelOptions}
            style={{ minWidth: 220 }}
            placeholder="Модель"
            showSearch
            filterOption={(input, opt) => (opt?.label ?? '').toLowerCase().includes(input.toLowerCase())}
          />
          <Button
            size="small"
            icon={<SettingOutlined />}
            onClick={() => {
              try { localStorage.removeItem(AI_API_KEY_STORAGE); } catch (_) {}
              setApiKey('');
              setApiKeyInput('');
            }}
          >
            Сменить ключ
          </Button>
          <Button size="small" danger icon={<ClearOutlined />} onClick={clearChat}>
            Очистить чат
          </Button>
        </Space>
      }
    >
      <div
        ref={listRef}
        style={{
          minHeight: 360,
          maxHeight: 500,
          overflowY: 'auto',
          marginBottom: 16,
          padding: 12,
          background: '#fafafa',
          borderRadius: 8,
          border: '1px solid #f0f0f0',
        }}
      >
        {messages.length === 0 && !streamingContent && (
          <div style={{ textAlign: 'center', padding: 24, color: '#8c8c8c' }}>
            <RobotOutlined style={{ fontSize: 32, marginBottom: 8 }} />
            <div>Спросите о долгах, попросите рекомендации или совет.</div>
            <div style={{ fontSize: 12, marginTop: 8 }}>
              Например: «Какой долг выгоднее погасить первым?», «Сколько у меня просрочки?», «Дай план платежей на месяц»
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            style={{
              display: 'flex',
              justifyContent: m.role === 'user' ? 'flex-end' : 'flex-start',
              marginBottom: 12,
            }}
          >
            <div
              style={{
                maxWidth: '85%',
                padding: '10px 14px',
                borderRadius: 12,
                background: m.role === 'user' ? '#1890ff' : '#fff',
                color: m.role === 'user' ? '#fff' : '#262626',
                border: m.role === 'assistant' ? '1px solid #e8e8e8' : 'none',
                boxShadow: m.role === 'assistant' ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              {m.role === 'user' && <UserOutlined style={{ marginRight: 6, opacity: 0.8 }} />}
              {m.role === 'assistant' && <RobotOutlined style={{ marginRight: 6, color: '#52c41a' }} />}
              {m.content}
            </div>
          </div>
        ))}
        {streamingContent && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', marginBottom: 12 }}>
            <div
              style={{
                maxWidth: '85%',
                padding: '10px 14px',
                borderRadius: 12,
                background: '#fff',
                border: '1px solid #e8e8e8',
                boxShadow: '0 1px 2px rgba(0,0,0,0.06)',
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
              }}
            >
              <RobotOutlined style={{ marginRight: 6, color: '#52c41a' }} />
              {streamingContent}
              <span className="ai-cursor" style={{ animation: 'blink 0.8s infinite' }}>▌</span>
            </div>
          </div>
        )}
      </div>
      <div className="ai-chat-input-wrap">
        <div className="ai-chat-input-inner">
          <TextArea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onPressEnter={(e) => { if (!e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            placeholder="Напишите вопрос или запрос... (Enter — отправить, Shift+Enter — новая строка)"
            autoSize={{ minRows: 2, maxRows: expandedInput ? 12 : 4 }}
            disabled={loading}
            className="ai-chat-textarea"
          />
          <Button
            type="text"
            size="small"
            icon={expandedInput ? <CompressOutlined /> : <ExpandAltOutlined />}
            onClick={() => setExpandedInput((v) => !v)}
            className="ai-chat-expand-btn"
            title={expandedInput ? 'Свернуть поле' : 'Развернуть поле'}
          />
        </div>
        <Button
          type="primary"
          icon={<SendOutlined />}
          onClick={sendMessage}
          loading={loading}
          className="ai-chat-send-btn"
        >
          Отправить
        </Button>
      </div>
    </Card>
  );
}
