import { lazy, Suspense } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";

import Home from "./pages/home";
const Auth = lazy(() => import("./pages/auth"));
const Checkout = lazy(() => import("./pages/checkout"));
const ProductDetails = lazy(() => import("./pages/product"));
const Cart = lazy(() => import("./pages/cart"));
const Wishlist = lazy(() => import("./pages/wishlist"));
const Shop = lazy(() => import("./pages/shop"));
const CategoryBrowse = lazy(() => import("./pages/categories"));
const StorePublic = lazy(() => import("./pages/store"));
const OrderConfirmation = lazy(() => import("./pages/orderConfirmation"));
const BecomeSeller = lazy(() => import("./pages/becomeSeller"));
const ForgotPassword = lazy(() => import("./pages/forgotPassword"));
const ResetPassword = lazy(() => import("./pages/resetPassword"));
const NotFound = lazy(() => import("./pages/notfound"));
const About = lazy(() => import("./pages/about"));
const Terms = lazy(() => import("./pages/terms"));
const Privacy = lazy(() => import("./pages/privacy"));
const Help = lazy(() => import("./pages/help"));
const OrderDetail = lazy(() => import("./pages/orderDetail"));

import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

const DashboardLayout = lazy(() => import("./pages/dashboard/dashboardLayout"));
const Inventory = lazy(() => import("./pages/dashboard/inventory"));
const Products = lazy(() => import("./pages/dashboard/products"));
const Overview = lazy(() => import("./pages/dashboard/overview"));
const MyOrders = lazy(() => import("./pages/dashboard/myOrders"));
const Sales = lazy(() => import("./pages/dashboard/sales"));
const StorePage = lazy(() => import("./pages/dashboard/store"));
const Notifications = lazy(() => import("./pages/dashboard/notifications"));
const Settings = lazy(() => import("./pages/dashboard/settings"));
const Profile = lazy(() => import("./pages/dashboard/profile"));
const Categories = lazy(() => import("./pages/dashboard/categories"));
const Sellers = lazy(() => import("./pages/dashboard/sellers"));
const Users = lazy(() => import("./pages/dashboard/users"));
const UserDetail = lazy(() => import("./pages/dashboard/userDetail"));
const Disputes = lazy(() => import("./pages/dashboard/disputes"));
const Deletions = lazy(() => import("./pages/dashboard/deletions"));
const AuditLog = lazy(() => import("./pages/dashboard/auditLog"));
const Incidents = lazy(() => import("./pages/dashboard/incidents"));
const Payments = lazy(() => import("./pages/dashboard/payments"));
const PaymentDetail = lazy(() => import("./pages/dashboard/paymentDetail"));
const SellerFinances = lazy(() => import("./pages/dashboard/finances"));

import { AuthProvider } from "./context/AuthContext";
import { CartProvider } from "./context/CartContext";
import { ToastProvider } from "./context/ToastContext";
import ToastContainer from "./components/ToastContainer";
import { WishlistProvider } from "./context/WishlistContext";
import { NotificationProvider } from "./context/notificationContext";

export default function App() {
  const location = useLocation();
  return (
    <div className="app">
      <ToastProvider>
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <NotificationProvider>
                <ToastContainer />
                <Navbar />

              <ErrorBoundary resetKey={location.pathname}>
                <Suspense fallback={<div role="status" style={{ minHeight: "45vh", display: "grid", placeItems: "center", color: "#737373" }}>Loading page…</div>}>
                <Routes>
                  {/* Guests and everyone */}
                  <Route path="/" element={<Home />} />
                  <Route path="/auth" element={<Auth />} />
                  <Route path="/auth/:mode" element={<Auth />} />
                  <Route path="/shop" element={<Shop />} />
                  <Route path="/categories" element={<CategoryBrowse />} />
                  <Route path="/products/:id" element={<ProductDetails />} />
                  <Route path="/stores/:id" element={<StorePublic />} />
                  <Route path="/cart" element={<Cart />} />
                  <Route path="/wishlist" element={<Wishlist />} />
                  <Route path="/about" element={<About />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="/privacy" element={<Privacy />} />
                  <Route path="/help" element={<Help />} />
                  <Route path="/forgot-password" element={<ForgotPassword />} />
                  <Route path="/reset-password" element={<ResetPassword />} />

                  {/* Logged in */}
                  <Route element={<ProtectedRoute />}>
                    <Route path="/checkout" element={<Checkout />} />
                    <Route path="/orders/:id/confirmation" element={<OrderConfirmation />} />
                    <Route path="/orders/:id" element={<OrderDetail />} />
                    <Route path="/become-seller" element={<BecomeSeller />} />
                  </Route>

                  {/* Dashboard: buyer, seller, admin */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute allowedRoles={["buyer", "seller", "admin"]}>
                        <DashboardLayout />
                      </ProtectedRoute>
                    }
                  >
                    <Route index element={<Overview />} />
                    <Route path="overview" element={<Overview />} />
                    <Route path="notifications" element={<Notifications />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="settings" element={<Settings />} />

                    {/* All account roles can shop and track their own purchases. */}
                    <Route
                      path="orders"
                      element={
                        <ProtectedRoute allowedRoles={["buyer", "seller", "admin"]}>
                          <MyOrders />
                        </ProtectedRoute>
                      }
                    />

                    {/* Seller only */}
                    <Route
                      path="inventory"
                      element={
                        <ProtectedRoute allowedRoles={["seller"]}>
                          <Inventory />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="sales"
                      element={
                        <ProtectedRoute allowedRoles={["seller"]}>
                          <Sales />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="store"
                      element={
                        <ProtectedRoute allowedRoles={["seller"]}>
                          <StorePage />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="finances"
                      element={
                        <ProtectedRoute allowedRoles={["seller"]}>
                          <SellerFinances />
                        </ProtectedRoute>
                      }
                    />

                    {/* Admin only */}
                    <Route
                      path="products"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Products />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="categories"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Categories />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="users"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Users />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="users/:id"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <UserDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="sellers"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Sellers />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="disputes"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Disputes />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="payments"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Payments />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="payments/:id"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <PaymentDetail />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="incidents"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Incidents />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="audit"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <AuditLog />
                        </ProtectedRoute>
                      }
                    />
                                        <Route
                      path="deletions"
                      element={
                        <ProtectedRoute allowedRoles={["admin"]}>
                          <Deletions />
                        </ProtectedRoute>
                      }
                    />
                  </Route>

                  <Route
                    path="/unauthorized"
                    element={<h1>403. You don't have access to this page</h1>}
                  />
                  <Route path="*" element={<NotFound />} />
                </Routes>
                </Suspense>
                </ErrorBoundary>
              </NotificationProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </ToastProvider>
    </div>
  );
}