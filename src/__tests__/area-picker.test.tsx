import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { AreaPicker } from "@/components/onboarding/area-picker";

function Harness({ initial = [] as string[] }) {
  const [value, setValue] = useState(initial);
  return (
    <>
      <AreaPicker value={value} onChange={setValue} />
      <output data-testid="value">{value.join("|")}</output>
    </>
  );
}
const value = () => screen.getByTestId("value").textContent;
const choose = (label: string, option: string) => fireEvent.change(screen.getByLabelText(label), { target: { value: option } });

describe("AreaPicker (worker service areas)", () => {
  it("adds a city thana, a district or a whole division", () => {
    render(<Harness />);
    choose("Division", "Dhaka");
    choose("District", "dhaka");
    choose("Upazila / thana", "mirpur-model");
    fireEvent.click(screen.getByRole("button", { name: "Add Mirpur Model, Dhaka" }));
    expect(value()).toBe("dhaka/dhaka/mirpur-model");
    choose("Division", "Sylhet");
    fireEvent.click(screen.getByRole("button", { name: "Add Sylhet division" }));
    expect(value()).toBe("dhaka/dhaka/mirpur-model|sylhet");
    fireEvent.click(screen.getByRole("button", { name: "Remove Mirpur Model, Dhaka" }));
    expect(value()).toBe("sylhet");
  });

  it("a broader area replaces the places inside it, and a place already covered cannot be added", () => {
    render(<Harness initial={["dhaka/gazipur/kaliakair"]} />);
    choose("Division", "Dhaka");
    choose("District", "gazipur");
    fireEvent.click(screen.getByRole("button", { name: "Add Gazipur district" }));
    expect(value()).toBe("dhaka/gazipur");
    choose("District", "gazipur");
    choose("Upazila / thana", "kapasia");
    expect(screen.getByRole("button", { name: "Add Kapasia, Gazipur" })).toBeDisabled();
    expect(screen.getByText("Already covered by an area you added.")).toBeInTheDocument();
  });
});
