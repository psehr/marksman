import { createRoot } from "react-dom/client";
import { useState } from "react";
import { AuthProvider, useAuth } from "../../src/components/auth/AuthProvider";
import { useBountyDetails } from "../../src/hooks/useBountyDetails";

const bountyId = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
function Details() {
  const { bounty, refreshFunding } = useBountyDetails(bountyId);
  return <>
    <output data-testid="status">{bounty?.status}</output>
    <button onClick={() => void refreshFunding()}>Reload details</button>
  </>;
}
function Probe() {
  const { user, refreshUser } = useAuth();
  const [visible, setVisible] = useState(true);
  return <>
    <output data-testid="account">{JSON.stringify(user)}</output>
    <button onClick={() => void refreshUser()}>Refresh session</button>
    <button onClick={() => setVisible(false)}>Hide details</button>
    {user && visible && <Details />}
  </>;
}
const root = createRoot(document.getElementById("root")!);
root.render(<AuthProvider><Probe /></AuthProvider>);
