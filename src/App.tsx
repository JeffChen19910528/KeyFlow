import { Suspense, lazy, useEffect, useMemo } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Alert, App as AntApp, ConfigProvider, Layout, Menu, Spin, Switch, Typography, theme as antTheme } from 'antd'
import enUS from 'antd/locale/en_US'
import zhTW from 'antd/locale/zh_TW'
import { useTranslation } from 'react-i18next'
import {
  BarChartOutlined, BookOutlined, DashboardOutlined, FontSizeOutlined, SettingOutlined, ThunderboltOutlined, TranslationOutlined,
} from '@ant-design/icons'
import { useApp } from './store/app'
import { Dashboard } from './pages/Dashboard'
import { Monitor } from './pages/Monitor'
import { MethodPage } from './pages/MethodPage'
import { Courses } from './pages/Courses'
import { Settings } from './pages/Settings'
import { LanguageSelect } from './components/LanguageSelect'
import { ErrorBoundary } from './components/ErrorBoundary'
import { setLanguage } from './i18n'

const Analytics = lazy(() => import('./pages/Analytics').then((m) => ({ default: m.Analytics })))

const NAV = [
  { key: '/', icon: <DashboardOutlined />, label: 'dashboard' },
  { key: '/monitor', icon: <ThunderboltOutlined />, label: 'monitor' },
  { key: '/english', icon: <FontSizeOutlined />, label: 'english' },
  { key: '/zhuyin', icon: <TranslationOutlined />, label: 'zhuyin' },
  { key: '/pinyin', icon: <TranslationOutlined />, label: 'pinyin' },
  { key: '/courses', icon: <BookOutlined />, label: 'courses' },
  { key: '/analytics', icon: <BarChartOutlined />, label: 'analytics' },
  { key: '/settings', icon: <SettingOutlined />, label: 'settings' },
]

export default function App() {
  const loaded = useApp((s) => s.loaded)
  const error = useApp((s) => s.error)
  const prefs = useApp((s) => s.prefs)
  const init = useApp((s) => s.init)
  const setPref = useApp((s) => s.setPref)
  const { t } = useTranslation()
  const loc = useLocation()

  useEffect(() => {
    void init()
  }, [init])
  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme
  }, [prefs.theme])
  // Switching language updates the whole UI immediately; no reload needed.
  useEffect(() => {
    void setLanguage(prefs.language)
  }, [prefs.language])

  const algorithm = prefs.theme === 'dark' ? antTheme.darkAlgorithm : antTheme.defaultAlgorithm
  const selected = useMemo(() => NAV.find((n) => n.key !== '/' && loc.pathname.startsWith(n.key))?.key ?? '/', [loc.pathname])

  return (
    <ConfigProvider
      locale={prefs.language === 'en-US' ? enUS : zhTW}
      theme={{ algorithm, token: { colorPrimary: prefs.theme === 'dark' ? '#818cf8' : '#4f46e5', borderRadius: 10 } }}
    >
      <AntApp>
        <Layout style={{ minHeight: '100%', background: 'var(--kf-bg)' }}>
          <Layout.Sider breakpoint="lg" collapsedWidth={64} width={220} theme={prefs.theme === 'dark' ? 'dark' : 'light'}>
            <div style={{ padding: '18px 16px', fontWeight: 700, fontSize: 20, whiteSpace: 'nowrap' }}>
              ⌨ <span className="kf-brand">{t('common:app.name')}</span>
            </div>
            <Menu
              mode="inline"
              selectedKeys={[selected]}
              items={NAV.map((n) => ({
                key: n.key,
                icon: n.icon,
                label: <Link to={n.key}>{t(`common:nav.${n.label}`)}</Link>,
              }))}
            />
          </Layout.Sider>
          <Layout style={{ background: 'transparent' }}>
            <Layout.Header className="kf-header">
              <LanguageSelect testId="lang-select-header" />
              <span className="kf-theme-toggle">
                <Typography.Text type="secondary" className="kf-theme-label">{t('common:theme.dark')}</Typography.Text>
                <Switch
                  checked={prefs.theme === 'dark'}
                  onChange={(c) => void setPref('theme', c ? 'dark' : 'light')}
                  aria-label={t('common:theme.toggle')}
                  data-testid="theme-switch"
                />
              </span>
            </Layout.Header>
            <Layout.Content className="kf-shell-content" style={{ width: '100%' }}>
              {error && (
                <Alert type="error" showIcon message={t('common:storageError.title')} description={error} style={{ marginBottom: 16 }} closable />
              )}
              {!loaded ? (
                <div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" tip={t('common:loading')}><div style={{ padding: 30 }} /></Spin></div>
              ) : (
                <ErrorBoundary>
                  <Suspense fallback={<div style={{ textAlign: 'center', padding: 80 }}><Spin size="large" /></div>}>
                    <Routes>
                      <Route path="/" element={<Dashboard />} />
                      <Route path="/monitor" element={<Monitor />} />
                      <Route path="/english" element={<MethodPage method="english" />} />
                      <Route path="/zhuyin" element={<MethodPage method="zhuyin" />} />
                      <Route path="/pinyin" element={<MethodPage method="pinyin" />} />
                      <Route path="/courses" element={<Courses />} />
                      <Route path="/analytics" element={<Analytics />} />
                      <Route path="/settings" element={<Settings />} />
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                  </Suspense>
                </ErrorBoundary>
              )}
            </Layout.Content>
          </Layout>
        </Layout>
      </AntApp>
    </ConfigProvider>
  )
}
