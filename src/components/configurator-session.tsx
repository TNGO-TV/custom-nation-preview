import { useEffect, useState } from "react";
import { useClientSession, type ClientSession } from "@/components/client-auth";
import { DEFAULT_CONFIGURATOR_TERMS } from "@/lib/rifle-quote";

const guestClient: ClientSession = {
  id: "guest",
  name: "",
  email: "",
  phone: "",
  city: "",
  verified: false,
  phone_verified: false,
};

/** Same client and terms source as `/customise`. */
export function useConfiguratorSession() {
  const { user } = useClientSession();
  const [terms, setTerms] = useState(DEFAULT_CONFIGURATOR_TERMS);
  const [catalogueUser, setCatalogueUser] = useState<ClientSession | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/quote?catalogue=1", { cache: "no-store", signal: controller.signal })
      .then((response) => response.json())
      .then((data) => {
        if (typeof data?.terms === "string" && data.terms.trim()) setTerms(data.terms);
        if (data?.user) setCatalogueUser(data.user);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);

  const client = user?.phone_verified ? user : catalogueUser?.phone_verified ? catalogueUser : guestClient;
  return { client, terms };
}

export function signedInConfiguratorClient(client: ClientSession | null | undefined) {
  return Boolean(client?.id && client.id !== "guest" && client.phone_verified);
}
