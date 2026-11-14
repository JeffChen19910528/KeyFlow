import { Component, type ErrorInfo, type ReactNode } from 'react'
import { Button, Result } from 'antd'
import { withTranslation, type WithTranslation } from 'react-i18next'

interface State {
  hasError: boolean
}

class Boundary extends Component<WithTranslation & { children: ReactNode }, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('KeyFlow UI error', error, info.componentStack)
  }

  render() {
    const { t, children } = this.props
    if (!this.state.hasError) return children
    return (
      <Result
        status="error"
        title={t('common:errorBoundary.title')}
        subTitle={t('common:errorBoundary.message')}
        extra={<Button type="primary" onClick={() => window.location.reload()}>{t('common:errorBoundary.reload')}</Button>}
      />
    )
  }
}

export const ErrorBoundary = withTranslation()(Boundary)
