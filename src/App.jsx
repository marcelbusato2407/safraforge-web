import AppRoutes from "./routes/AppRoutes.jsx";
import ErrorProvider from "./contexts/ErrorProvider.jsx";

export default function App() {
    return (
        <ErrorProvider>
            <AppRoutes />
        </ErrorProvider>
    );
}
