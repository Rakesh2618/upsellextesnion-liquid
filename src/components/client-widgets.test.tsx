// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { FaqList } from "./client-widgets";

describe("FAQ component", () => { it("renders accessible accordion questions", () => { render(<FaqList />); const question = screen.getByText("Does BundleBoost edit theme code?"); expect(question).toBeInTheDocument(); expect(screen.getAllByRole("group")).toHaveLength(5); fireEvent.click(question); expect(screen.getByText(/Theme App Extension/)).toBeVisible(); }); });
