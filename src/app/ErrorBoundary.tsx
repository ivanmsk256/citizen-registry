import { Component, type ReactNode } from "react";
import { Button, Result } from "antd";

export class ErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? (
      <Result
        status="error"
        title="Не удалось открыть приложение"
        subTitle="Перезагрузите страницу, чтобы попробовать ещё раз."
        extra={
          <Button type="primary" onClick={() => window.location.reload()}>
            Перезагрузить
          </Button>
        }
      />
    ) : (
      this.props.children
    );
  }
}
