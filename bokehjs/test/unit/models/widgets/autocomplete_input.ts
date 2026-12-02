import {expect} from "#framework/assertions"
import {display} from "#framework/layouts"

import {AutocompleteInput} from "@bokehjs/models/widgets"

describe("AutocompleteInput", () => {
  it("updates local completions before arrow navigation", async () => {
    const obj = AutocompleteInput.create({completions: ["aaa", "aab", "aac"], min_characters: 0})
    const {view} = await display(obj, [500, 300])
    view.input_el.dispatchEvent(new FocusEvent("focusin"))
    view.input_el.dispatchEvent(new KeyboardEvent("keyup", {key: "ArrowDown"}))
    view.input_el.dispatchEvent(new KeyboardEvent("keyup", {key: "ArrowDown"}))
    expect(view.shadow_el.querySelector(".bk-menu > .bk-active")?.textContent).to.be.equal("aac")
  })

  it("should support search_strategy='starts_with'", async () => {
    const completions = ["123", "1123", "231", "1324", "3211"]
    const obj = AutocompleteInput.create({completions, search_strategy: "starts_with"})
    const {view} = await display(obj, [500, 300])

    expect(view.compute_completions("23")).to.be.equal(["231"])
    expect(view.compute_completions("32")).to.be.equal(["3211"])
  })

  it("should support search_strategy='includes'", async () => {
    const completions = ["123", "1123", "231", "1324", "3211"]
    const obj = AutocompleteInput.create({completions, search_strategy: "includes"})
    const {view} = await display(obj, [500, 300])

    expect(view.compute_completions("23")).to.be.equal(["123", "1123", "231"])
    expect(view.compute_completions("32")).to.be.equal(["1324", "3211"])
  })

  it("shows completions returned by an endpoint", async () => {
    const original_fetch = globalThis.fetch
    try {
      let requests = 0
      globalThis.fetch = async () => {
        requests += 1
        return Response.json(["remote result"])
      }
      const obj = AutocompleteInput.create({completions_url: "/complete", min_characters: 1})
      const {view} = await display(obj, [500, 300])
      view.input_el.focus()
      view.input_el.value = "r"
      view.input_el.dispatchEvent(new Event("input", {bubbles: true}))
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(requests).to.be.equal(1)
      expect(view.shadow_el.textContent.includes("remote result")).to.be.true
      const item = [...view.shadow_el.querySelectorAll("div")].find((el) => el.textContent == "remote result" && el.children.length == 0)!
      item.dispatchEvent(new PointerEvent("pointerdown", {bubbles: true}))
      item.click()
      await new Promise((resolve) => setTimeout(resolve, 50))
      expect(obj.value).to.be.equal("remote result")
      expect(requests).to.be.equal(1)
    } finally {
      globalThis.fetch = original_fetch
    }
  })
})
