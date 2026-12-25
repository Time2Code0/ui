import { Alert, AlertDescription, AlertTitle } from "@/registry/ui/alert";

export function Particle() {
  return (
    <Alert>
      <AlertTitle>Heads up!</AlertTitle>
      <AlertDescription>
        <p className="text-pretty">Describe what can be done about it here.</p>
      </AlertDescription>
    </Alert>
  );
}
