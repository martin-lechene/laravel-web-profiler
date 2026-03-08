import { createBrowserRouter } from "react-router";
import Layout from "@/components/Layout";
import ProfileListPage from "@/pages/ProfileListPage";
import ProfileLayout from "@/pages/ProfileLayout";
import DefaultPanelRedirect from "@/pages/DefaultPanelRedirect";
import PanelPage from "@/pages/PanelPage";
import TimelinePage from "@/pages/TimelinePage";

export const router = createBrowserRouter(
  [
    {
      path: "/",
      element: <Layout />,
      children: [
        { index: true, element: <ProfileListPage /> },
        {
          path: ":token",
          element: <ProfileLayout />,
          children: [
            { index: true, element: <DefaultPanelRedirect /> },
            // timeline BEFORE :panel to avoid conflict
            { path: "timeline", element: <TimelinePage /> },
            { path: ":panel", element: <PanelPage /> },
          ],
        },
      ],
    },
  ],
  { basename: "/_profiler" },
);
