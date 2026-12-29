import { describe, it, expect } from "vitest";
import { parseComposeYamlToConfig } from "@/lib/composeYamlHelper";

describe("composeYamlHelper", () => {
  it("parses services, ports, environment, networks, and volumes", () => {
    const yaml = `
version: "3.9"
services:
  api:
    image: node:20-alpine
    restart: unless-stopped
    ports:
      - "3000:3000"
    environment:
      NODE_ENV: production
    depends_on:
      - db
    networks:
      - backend
  db:
    image: postgres:16
    volumes:
      - pgdata:/var/lib/postgresql/data
    networks:
      - backend
networks:
  backend:
volumes:
  pgdata:
`;

    const parsed = parseComposeYamlToConfig(yaml);

    expect(parsed.version).toBe("3.9");
    expect(parsed.availableNetworks).toEqual(["backend"]);
    expect(parsed.availableVolumes).toEqual(["pgdata"]);
    expect(parsed.services).toHaveLength(2);

    const api = parsed.services.find((s) => s.name === "api");
    expect(api?.image).toBe("node:20-alpine");
    expect(api?.restart).toBe("unless-stopped");
    expect(api?.ports).toEqual(["3000:3000"]);
    expect(api?.environment).toEqual(["NODE_ENV=production"]);
    expect(api?.depends_on).toEqual(["db"]);
    expect(api?.networks).toEqual(["backend"]);

    const db = parsed.services.find((s) => s.name === "db");
    expect(db?.image).toBe("postgres:16");
    expect(db?.volumes).toEqual(["pgdata:/var/lib/postgresql/data"]);
  });

  it("handles empty or malformed YAML gracefully", () => {
    const parsed = parseComposeYamlToConfig("");
    expect(parsed.services).toEqual([]);
    expect(parsed.availableNetworks).toEqual([]);
    expect(parsed.availableVolumes).toEqual([]);
  });
});
