'use client';

import React from 'react';
import { useAdmin } from './_components/AdminContext';
import OverviewPanel from './_components/panels/OverviewPanel';
import DestinationsPanel from './_components/panels/DestinationsPanel';
import TransportPanel from './_components/panels/TransportPanel';
import ClimatePanel from './_components/panels/ClimatePanel';
import ImportPanel from './_components/panels/ImportPanel';
import LogsPanel from './_components/panels/LogsPanel';
import UsersPanel from './_components/panels/UsersPanel';
import CmsPanel from './_components/panels/CmsPanel';

export default function AdminConsolePage() {
  const { activeTab } = useAdmin();

  switch (activeTab) {
    case 'destinations':
      return <DestinationsPanel />;
    case 'transport':
      return <TransportPanel />;
    case 'climate':
      return <ClimatePanel />;
    case 'import':
      return <ImportPanel />;
    case 'logs':
      return <LogsPanel />;
    case 'users':
      return <UsersPanel />;
    case 'cms':
      return <CmsPanel />;
    case 'overview':
    default:
      return <OverviewPanel />;
  }
}
