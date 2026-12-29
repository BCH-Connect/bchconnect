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
	useConnect,
	useDisconnect,
	useLifecycleEvent,
	useRequest,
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

	it("should type a connected session by the protocol it connects over", () => {
		const { connect } = useConnect();

		expectTypeOf(
			connect("demo"),
		).resolves.toEqualTypeOf<Session<DemoProtocol> | null>();
		expectTypeOf(connect()).resolves.toEqualTypeOf<DemoSession | null>();
	});

	it("should reject connecting over a protocol that is not registered", () => {
		const { connect } = useConnect();
		// @ts-expect-error - "metamask" is not a registered protocol id.
		void connect("metamask");
	});

	it("should require a protocol when the component renders the pairing", () => {
		const { connect } = useConnect({ pairing: true });
		// @ts-expect-error - without a protocol the ui would pair, not the component.
		void connect();
	});

	it("should type a request like the client's own", () => {
		const client = useClient();
		const session = useSession("demo");
		const { request } = useRequest();
		if (session === null) return;

		expectTypeOf(
			request(session, "sign_message", { message: "Hello" }),
		).resolves.toEqualTypeOf<Awaited<
			ReturnType<typeof client.request<typeof session, "sign_message">>
		> | null>();
	});

	it("should reject a method the session's protocol does not have", () => {
		const { request } = useRequest();
		const session = useSession("demo");
		if (session === null) return;

		// @ts-expect-error - "teleport" is not a method of the demo protocol.
		void request(session, "teleport", undefined);
	});

	it("should type a request by the protocol a session is narrowed to", () => {
		const { request } = useRequest();
		const session = useSession();
		if (session?.protocol !== "demo") return;

		void request(session, "sign_message", { message: "Hello" });
	});

	it("should disconnect a session of any registered protocol", () => {
		const { disconnect } = useDisconnect();

		expectTypeOf(disconnect)
			.parameter(0)
			.toEqualTypeOf<DemoSession | undefined>();
	});
});
