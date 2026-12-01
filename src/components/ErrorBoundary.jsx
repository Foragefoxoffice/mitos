import { Component } from "react";

// App-wide crash screen: a render error anywhere shows this instead of a
// blank white page (the mobile app has the same in App.jsx).
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("App crashed:", error, info?.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center bg-page px-4">
        <div className="bg-white rounded-2xl shadow-lg max-w-sm w-full p-8 text-center">
          <h1 className="text-xl font-bold text-slate-900 mb-2">Something went wrong</h1>
          <p className="text-slate-600 text-sm mb-6">
            This page ran into a problem. Try again, or go back to your dashboard.
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false })}
            className="w-full bg-primary hover:bg-primary-hover text-white font-semibold py-3 rounded-xl"
          >
            Try again
          </button>
          <a
            href="/user/dashboard"
            onClick={(e) => { e.preventDefault(); window.location.assign("/user/dashboard"); }}
            className="block mt-3 text-sm text-accent font-semibold hover:underline"
          >
            Go to dashboard
          </a>
        </div>
      </div>
    );
  }
}
