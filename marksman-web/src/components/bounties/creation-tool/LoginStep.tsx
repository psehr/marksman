import LoadingStatus from "@/components/ui/LoadingStatus";
import { AuthButton } from "@/components/auth/AuthButton";
import Button from "@/components/ui/Button";
import type { LoginStepProps } from "./creation-tool.types";

export default function LoginStep({ props }: { props: LoginStepProps }) {
  return (
    <div className="flex place-content-center">
      {props.accountLoading ? <LoadingStatus>Loading account...</LoadingStatus> : null}
      {props.accountError ? (
        <div className="flex flex-col gap-2">
          <p role="alert">{props.accountError}</p>
          <Button onClick={props.refreshUser} type="button">
            Retry
          </Button>
        </div>
      ) : null}
      {!props.accountLoading && !props.accountError && !props.user ? (
        <AuthButton />
      ) : null}
      {!props.accountLoading && props.user ? (
        <div className="flex flex-col gap-2">
          <p>Logged in as {props.user.identity.username}</p>
        </div>
      ) : null}
    </div>
  );
}
