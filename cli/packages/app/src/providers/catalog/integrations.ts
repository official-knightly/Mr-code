import type { Accessor } from "solid-js"

// MR CODE does not discover, authenticate, or synchronize hosted model integrations.
export function useIntegrations(_directory: Accessor<string | undefined>) {
  return {
    ready: () => true,
    list: () => [],
  }
}
