import React, { useState, useRef } from 'react';
import { ConfigProvider, Layout, Menu, Button, Typography, Space, message, Popconfirm } from 'antd';
import ruRU from 'antd/locale/ru_RU';
import { CalendarOutlined, UnorderedListOutlined, BarChartOutlined, PlusOutlined, ExportOutlined, ImportOutlined, DeleteOutlined, CommentOutlined } from '@ant-design/icons';
import 'dayjs/locale/ru';
import dayjs from 'dayjs';
import './App.css';

import { AppProvider, useApp } from './context/AppContext';
import AddDebtForm from './components/AddDebtForm';
import DebtList from './components/DebtList';
import PaymentCalendar from './components/PaymentCalendar';
import Analytics from './components/Analytics';
import AIChatPage from './components/AIChatPage';

dayjs.locale('ru');

const { Header, Content } = Layout;
const { Title } = Typography;

const PAGES = {
  list: 'list',
  calendar: 'calendar',
  analytics: 'analytics',
  ai: 'ai',
};

function DataActions() {
  const { debts, setDebts } = useApp();
  const fileInputRef = useRef(null);

  const handleExport = () => {
    const data = JSON.stringify(debts, null, 2);
    const blob = new Blob([data], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `debts_export_${dayjs().format('YYYY-MM-DD')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    message.success('Данные экспортированы');
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleImportChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target?.result;
        if (typeof text !== 'string') throw new Error('Неверный формат');
        const data = JSON.parse(text);
        if (!Array.isArray(data)) throw new Error('Файл должен содержать массив данных');
        setDebts(data);
        message.success(`Импортировано долгов: ${data.length}`);
      } catch (err) {
        message.error(err.message || 'Ошибка при импорте. Проверьте формат файла.');
      }
      e.target.value = '';
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleClear = () => {
    setDebts([]);
    message.success('Все данные очищены');
  };

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.json"
        style={{ display: 'none' }}
        onChange={handleImportChange}
      />
      <Space>
        <Button icon={<ExportOutlined />} onClick={handleExport}>
          Экспорт
        </Button>
        <Button icon={<ImportOutlined />} onClick={handleImportClick}>
          Импорт
        </Button>
        <Popconfirm
          title="Очистить все данные?"
          description="Все долги и отметки о платежах будут удалены. Это действие нельзя отменить."
          onConfirm={handleClear}
          okText="Очистить"
          cancelText="Отмена"
          okButtonProps={{ danger: true }}
        >
          <Button danger icon={<DeleteOutlined />}>
            Очистить
          </Button>
        </Popconfirm>
      </Space>
    </>
  );
}

function AppContent() {
  const [page, setPage] = useState(PAGES.calendar);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editingDebt, setEditingDebt] = useState(null);

  const menuItems = [
    { key: PAGES.calendar, icon: <CalendarOutlined />, label: 'График платежей' },
    { key: PAGES.list, icon: <UnorderedListOutlined />, label: 'Мои долги' },
    { key: PAGES.analytics, icon: <BarChartOutlined />, label: 'Аналитика' },
    { key: PAGES.ai, icon: <CommentOutlined />, label: 'Чат с ИИ' },
  ];

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px' }}>
        <Space>
          <Title level={4} style={{ margin: 0, color: '#fff' }}>
            Учёт долгов
          </Title>
          <Menu
            theme="dark"
            mode="horizontal"
            selectedKeys={[page]}
            items={menuItems}
            onClick={({ key }) => setPage(key)}
            style={{ flex: 1, minWidth: 320 }}
          />
        </Space>
        <Space>
          <DataActions />
          <Button type="primary" icon={<PlusOutlined />} onClick={() => { setEditingDebt(null); setAddModalOpen(true); }}>
            Добавить долг
          </Button>
        </Space>
      </Header>
      <Content style={{ padding: 24 }}>
        {page === PAGES.list && (
          <DebtList
            onEditDebt={(debt) => {
              setEditingDebt(debt);
              setAddModalOpen(true);
            }}
          />
        )}
        {page === PAGES.calendar && <PaymentCalendar />}
        {page === PAGES.analytics && <Analytics />}
        {page === PAGES.ai && <AIChatPage />}
      </Content>
      <AddDebtForm
        open={addModalOpen}
        onClose={() => { setAddModalOpen(false); setEditingDebt(null); }}
        editingDebt={editingDebt}
      />
    </Layout>
  );
}

function App() {
  return (
    <ConfigProvider locale={ruRU}>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ConfigProvider>
  );
}

export default App;
