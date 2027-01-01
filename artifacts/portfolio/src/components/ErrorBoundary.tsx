import { Component, type ReactNode } from "react";

interface Props { children: ReactNode; fallback: ReactNode }

export default class ErrorBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() { return { failed: true }; }

  componentDidCatch(error: unknown, info: { componentStack: string }) {
    console.error("[ErrorBoundary] Caught:", error, info.componentStack);
  }

  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
