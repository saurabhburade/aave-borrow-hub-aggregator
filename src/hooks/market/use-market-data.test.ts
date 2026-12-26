import { useReserves } from "@aave/react"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { expect, it, vi } from "vitest"
import type { AppChainId } from "@/configs/chain-ids"
import { useMarketData } from "./use-market-data"

vi.mock("@aave/react", async (importOriginal) => {
  const aave = await importOriginal<typeof import("@aave/react")>()
  const chains = [
    { chainId: aave.chainId(1), icon: "", name: "Ethereum" },
    { chainId: aave.chainId(43114), icon: "", name: "Avalanche" },
  ]
  const emptyResult = { data: [], loading: false }

  return {
    ...aave,
    useChains: (options: Parameters<typeof aave.useChains>[0]) => {
      const query = options?.query
      if (!query || !("chainIds" in query) || !query.chainIds) {
        return {
          error: new Error(
            "[GraphQL] Chain.nativeWrappedToken is not indexed yet [GraphQL] Chain.nativeInfo is not indexed yet"
          ),
          loading: false,
        }
      }

      const { chainIds } = query
      return {
        data: chains.filter((chain) => chainIds.includes(chain.chainId)),
        loading: false,
      }
    },
    useReserves: vi.fn(() => emptyResult),
    useUserBorrows: () => emptyResult,
    useUserPositions: () => emptyResult,
    useUserSupplies: () => emptyResult,
  }
})

function MarketStatus({ chainId }: { chainId: AppChainId }) {
  const { chainOptions, error } = useMarketData({ address: undefined, chainId })

  return error?.message ?? chainOptions.map((chain) => chain.name).join(", ")
}

it.each([1, 43114] as const)(
  "loads reserves for chain %i when the all-chains query fails",
  (chainId) => {
    expect(renderToStaticMarkup(createElement(MarketStatus, { chainId }))).toBe(
      "Ethereum, Avalanche"
    )
    expect(useReserves).toHaveBeenLastCalledWith(
      expect.objectContaining({ query: { chainIds: [chainId] }, pause: false })
    )
  }
)
