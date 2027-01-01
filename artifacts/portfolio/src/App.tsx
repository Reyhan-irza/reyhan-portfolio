import { lazy, Suspense } from "react";
import { Switch, Route, Router as WouterRouter } from "wouter";
import ErrorBoundary from "@/components/ErrorBoundary";
import Home from "@/pages/Home";
import MotionFallback from "@/components/MotionFallback";
import NotFound from "@/pages/not-found";

const AdminLogin = lazy(() => import("@/pages/AdminLogin"));
const AdminDashboard = lazy(() => import("@/pages/AdminDashboard"));

function RouteLoadingState() {
  return <main className="grid min-h-dvh place-items-center bg-[#008080] text-white" role="status">Memuat...</main>;
}

function Router() {
  return (
    <Suspense fallback={<RouteLoadingState />}>
      <Switch>
        <Route path="/"                component={Home}           />
        <Route path="/admin"           component={AdminLogin}     />
        <Route path="/admin/dashboard" component={AdminDashboard} />
        <Route                         component={NotFound}       />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <ErrorBoundary fallback={<MotionFallback />}>
      <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
        <Router />
      </WouterRouter>
    </ErrorBoundary>
  );
}

export default App;
