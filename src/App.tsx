import { RouterProvider } from "react-router-dom";
import { router } from "./router";

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

export default function App() {
  return <RouterProvider router={router} />;
}
