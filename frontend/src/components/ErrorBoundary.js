import React from "react";

/**
 * Catches render errors in a subtree so one broken widget never blanks the page.
 * Pass `resetKey` to clear the error when the underlying data changes.
 */
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    // eslint-disable-next-line no-console
    console.error("[ErrorBoundary]", this.props.name || "", error, info?.componentStack);
  }

  componentDidUpdate(prev) {
    if (this.state.hasError && prev.resetKey !== this.props.resetKey) this.setState({ hasError: false });
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) return this.props.fallback;
      return (
        <p className="m-0 italic" role="alert" data-testid={this.props.testId || "error-boundary-fallback"}>
          Something went wrong showing this part. The rest of the page still works.
        </p>
      );
    }
    return this.props.children;
  }
}
