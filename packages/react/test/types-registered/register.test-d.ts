import type {
	LibauthSigning,
	MessageSigning,
	RegisteredClient,
	Session,
} from "@bchconnect/core";
import type { DemoAltProtocol, DemoProtocol } from "@bchconnect/test-utils";
import { describe, expectTypeOf, it } from "vitest";
import {
	useCapability,
	useClient,
	useLifecycleEvent,
	useSession,
	useSessions,
} from "../../src/index.js";
import type { createDemoClient } from "../fixtures/client.js";

type DemoClient = ReturnType<typeof createDemoClient>["client"];
type DemoSession = Session<DemoProtocol> | Session<DemoAltProtocol>;

// A separate program: augmenting Register is global.
declare module "@bchconnect/core" {
	interface Register {
		client: DemoClient;
	}
}

describe("hooks with a registered client", () => {
	it("should return the registered client", () => {
		expectTypeOf<RegisteredClient>().toEqualTypeOf<DemoClient>();
		expectTypeOf(useClient()).toEqualTypeOf<DemoClient>();
	});

	it("should type sessions as the registered protocols' sessions", () => {
		expectTypeOf(useSession()).toEqualTypeOf<DemoSession | null>();
		expectTypeOf(useSessions()).toEqualTypeOf<readonly DemoSession[]>();
	});

	it("should narrow the session to the given protocol", () => {
		expectTypeOf(
			useSession("demo"),
		).toEqualTypeOf<Session<DemoProtocol> | null>();
		expectTypeOf(
			useSession("demo-alt"),
		).toEqualTypeOf<Session<DemoAltProtocol> | null>();
	});

	it("should type the narrowed session like the client's own accessor", () => {
		expectTypeOf(useSession("demo")).toEqualTypeOf(useClient().session("demo"));
	});

	it("should type a generic protocol's session interchangeably with the client's own accessor", () => {
		// TypeScript writes the two unresolved types in different forms, so this checks assignability both ways.
		function useNarrowed<K extends "demo" | "demo-alt">(protocol: K) {
			let fromHook = useSession(protocol);
			let fromClient = useClient().session(protocol);
			fromHook = fromClient;
			fromClient = fromHook;
			return [fromHook, fromClient];
		}

		expectTypeOf(useNarrowed).toBeFunction();
	});

	it("should reject a protocol that is not registered", () => {
		// @ts-expect-error - "metamask" is not a registered protocol id.
		useSession("metamask");
	});
	it("should type a capability by the session's protocol", () => {
		const demo = useSession("demo");
		const alt = useSession("demo-alt");

		expectTypeOf(
			useCapability(demo, "libauth-signing"),
		).toEqualTypeOf<LibauthSigning | null>();
		expectTypeOf(
			useCapability(demo, "message-signing"),
		).toEqualTypeOf<MessageSigning | null>();
		expectTypeOf(useCapability(alt, "libauth-signing")).toEqualTypeOf<null>();
	});

	it("should type a capability like the client's own accessor", () => {
		const client = useClient();
		const session = useSession("demo");
		const signing = useCapability(session, "message-signing");
		if (session === null) return;

		expectTypeOf(signing).toEqualTypeOf(
			client.capability(session, "message-signing"),
		);
	});

	it("should reject a capability that is not registered", () => {
		// @ts-expect-error - "teleport" is not a registered capability.
		useCapability(useSession(), "teleport");
	});

	it("should type a lifecycle event's payload by the registered protocols", () => {
		useLifecycleEvent("session:connected", (payload) => {
			expectTypeOf(payload).toEqualTypeOf<{ session: DemoSession }>();
		});
		useLifecycleEvent("session:disconnected", (payload) => {
			expectTypeOf(payload.reason).toEqualTypeOf<
				"user" | "wallet" | "expired" | "error"
			>();
		});
	});

	it("should reject an event the client does not emit", () => {
		// @ts-expect-error - "session:teleported" is not a lifecycle event.
		useLifecycleEvent("session:teleported", () => {});
	});
});
