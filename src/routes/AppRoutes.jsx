import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import Login from "../pages/Login/Login.jsx";
import Register from "../pages/Register/Register.jsx";
import ForgotPassword from "../pages/ForgotPassword/ForgotPassword.jsx";
import ResetPassword from "../pages/ResetPassword/ResetPassword.jsx";
import ChangePassword from "../pages/ChangePassword/ChangePassword.jsx";
import MainLayout from "../layouts/MainLayout/MainLayout.jsx";
import Home from "../pages/Home/Home.jsx";
import Sales from "../pages/Sales/Sales.jsx";
import Deliveries from "../pages/Deliveries/Deliveries.jsx";
import Payments from "../pages/Payments/Payments.jsx";
import Customers from "../pages/Customers/Customers.jsx";
import Inventory from "../pages/Inventory/Inventory.jsx";
import Products from "../pages/Products/Products.jsx";
import Reports from "../pages/Reports/Reports.jsx";
import Settings from "../pages/Settings/Settings.jsx";
import ProtectedRoute from "./ProtectedRoute.jsx";

// Paths stay in Portuguese because the users see them in the address bar.
const MODULE_ROUTES = [
    { path: "/vendas", module: "SALES", element: <Sales /> },
    { path: "/entregas", module: "DELIVERIES", element: <Deliveries /> },
    { path: "/recebimentos", module: "PAYMENTS", element: <Payments /> },
    { path: "/clientes", module: "CUSTOMERS", element: <Customers /> },
    { path: "/estoque", module: "INVENTORY", element: <Inventory /> },
    { path: "/produtos", module: "PRODUCTS", element: <Products /> },
    { path: "/relatorios", module: "REPORTS", element: <Reports /> },
];

export default function AppRoutes() {
    return (
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Login />} />
                <Route path="/cadastro" element={<Register />} />
                <Route path="/recuperar-senha" element={<ForgotPassword />} />
                <Route path="/redefinir-senha" element={<ResetPassword />} />
                <Route path="/trocar-senha" element={<ChangePassword />} />

                <Route element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
                    <Route path="/inicio" element={<Home />} />
                    {MODULE_ROUTES.map((route) => (
                        <Route
                            key={route.path}
                            path={route.path}
                            element={<ProtectedRoute module={route.module}>{route.element}</ProtectedRoute>}
                        />
                    ))}
                    <Route path="/configuracoes" element={<Settings />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </BrowserRouter>
    );
}
