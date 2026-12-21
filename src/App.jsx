import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import SiteLayout from "./components/SiteLayout";
import ProtectedRoute from "./components/admin/ProtectedRoute";
import Home from "./pages/Home";
import NotFound from "./pages/NotFound";

const Products = lazy(() => import("./pages/Products"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const About = lazy(() => import("./pages/About"));
const Contact = lazy(() => import("./pages/Contact"));

// Admin code is split out so public visitors never download it.
const AdminLayout = lazy(() => import("./components/admin/AdminLayout"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const AdminProducts = lazy(() => import("./pages/admin/AdminProducts"));
const AdminProductEdit = lazy(() => import("./pages/admin/AdminProductEdit"));
const AdminCategories = lazy(() => import("./pages/admin/AdminCategories"));
const AdminCategoryEdit = lazy(() => import("./pages/admin/AdminCategoryEdit"));
const AdminEnquiries = lazy(() => import("./pages/admin/AdminEnquiries"));
const AdminImport = lazy(() => import("./pages/admin/AdminImport"));

function Loader() {
  return (
    <div className="page-loader" role="status" aria-label="Loading">
      <span />
    </div>
  );
}

const Page = ({ children }) => <Suspense fallback={<Loader />}>{children}</Suspense>;

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<SiteLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/products" element={<Page><Products /></Page>} />
          <Route path="/products/:slug" element={<Page><ProductDetail /></Page>} />
          <Route path="/about" element={<Page><About /></Page>} />
          <Route path="/contact" element={<Page><Contact /></Page>} />
          <Route path="*" element={<NotFound />} />
        </Route>

        <Route path="/admin/login" element={<Page><AdminLogin /></Page>} />

        <Route element={<ProtectedRoute />}>
          <Route element={<Page><AdminLayout /></Page>}>
            <Route path="/admin" element={<Page><AdminProducts /></Page>} />
            <Route path="/admin/products/new" element={<Page><AdminProductEdit /></Page>} />
            <Route path="/admin/products/:id/edit" element={<Page><AdminProductEdit /></Page>} />
            <Route path="/admin/categories" element={<Page><AdminCategories /></Page>} />
            <Route path="/admin/categories/new" element={<Page><AdminCategoryEdit /></Page>} />
            <Route path="/admin/categories/:slug/edit" element={<Page><AdminCategoryEdit /></Page>} />
            <Route path="/admin/enquiries" element={<Page><AdminEnquiries /></Page>} />
            <Route path="/admin/import" element={<Page><AdminImport /></Page>} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
