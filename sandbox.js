/*
Copyright © 2026 Cary Coutant

This program is free software: you can redistribute it and/or modify it
under the terms of the GNU General Public License as published by the
Free Software Foundation, either version 3 of the License, or (at your
option) any later version.

This program is distributed in the hope that it will be useful, but
WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the GNU General
Public License for more details.

You should have received a copy of the GNU General Public License along
with this program. If not, see <https://www.gnu.org/licenses/>.
*/

var context;

// Class Controller handles the input box and top-level logic.

class Controller {
    constructor(inputbox, eview, sview) {
        this.inputbox = inputbox;
        this.eview = eview;
        this.sview = sview;
        this.error_p = document.getElementById("error");
        this.note_p = document.getElementById("note");
        this.run_button = document.getElementById("runbutton");
        this.implpush_button = document.getElementById("implpush");
        this.pmodel_button = document.getElementById("pmodel");
        this.mmodel_button = document.getElementById("mmodel");
        this.permalink = document.getElementById("permalink");

        context = new Context();
        this.expr = new Expr(eview);
        this.stack = new Stack(sview);
        this.control_key_pressed = false;
        this.live_evaluation = true;

        let has_touch = "ontouchend" in document;
        this.small_screen = has_touch && window.matchMedia("(height < 1024px)").matches;

        this.init();
    }

    init() {
        let controller = this;
        let inputbox = this.inputbox;

        // Handle keyboard input, and parse the input when
        // the Enter key is pressed.
        inputbox.addEventListener("keydown", (e) => {
            // console.log(e.key);
            this.clear_error();
            if (e.key == "Enter") {
                e.preventDefault();
                controller.parse(inputbox.value);
            } else if (e.key == "Control") {
                controller.control_key_pressed = true;
            } else if (e.key == "ArrowUp") {
                e.preventDefault();
                controller.step_backward();
            } else if (e.key == "ArrowDown") {
                e.preventDefault();
                controller.step_forward();
            } else if (controller.control_key_pressed) {
                e.preventDefault();
            } else if (e.key == "Backspace" && inputbox.value == "") {
                e.preventDefault();
                controller.edit_prev_op();
            }
        });
        inputbox.addEventListener("keyup", (e) => {
            // console.log(e.key);
            if (e.key == "Control") {
                controller.control_key_pressed = false;
            }
        });

        // Set up the expression class radio buttons.
        let locexpr_button = document.getElementById("locexpr");
        let valexpr_button = document.getElementById("valexpr");
        locexpr_button.addEventListener("click", () => {
            if (locexpr_button.checked)
                context.set_expr_class("loc");
        });
        valexpr_button.addEventListener("click", () => {
            if (valexpr_button.checked)
                context.set_expr_class("val");
        });

        // Set up the implicit push checkbox.
        let implpush_button = document.getElementById("implpush");
        implpush_button.addEventListener("change", () => {
            if (implpush_button.checked)
                controller.add_implicit_push();
            else
                controller.remove_implicit_push();
        });

        // Set up the composite model radio buttons.
        this.pmodel_button.addEventListener("click", () => {
            if (this.pmodel_button.checked)
                context.set_composite_model("p");
        });
        this.mmodel_button.addEventListener("click", () => {
            if (this.mmodel_button.checked)
                context.set_composite_model("m");
        });

        // Set up the Run button.
        this.run_button.addEventListener("click", () => {
            if (!controller.live_evaluation)
                controller.resume();
            else
                controller.pause();
            if (!controller.small_screen)
                inputbox.focus();
        });

        // Set up the Rewind button.
        let rewind_button = document.getElementById("rewindbutton");
        rewind_button.addEventListener("click", () => {
            controller.rewind();
            if (!this.small_screen)
                inputbox.focus();
        });

        // Set up the Step Backward button.
        let back_button = document.getElementById("backbutton");
        back_button.addEventListener("click", () => {
            controller.step_backward();
            if (!this.small_screen)
                inputbox.focus();
        });

        // Set up the Step Forward button.
        let fwd_button = document.getElementById("fwdbutton");
        fwd_button.addEventListener("click", () => {
            controller.step_forward();
            if (!this.small_screen)
                inputbox.focus();
        });

        // Set up the Clear button.
        let clear_button = document.getElementById("clearbutton");
        let expr = this.expr;
        let stack = this.stack;
        clear_button.addEventListener("click", () => {
            this.clear();
        });

        // Capture clicks anywhere in the evaluation area.
        let container = document.getElementsByClassName("exprstackcontainer").item(0);
        container.addEventListener("click", () => {
            if (!this.small_screen)
                inputbox.focus();
        });

        // Initialize context and expression from hash fragment.
        if (window.location.hash) {
            this.load_state_from_hashfrag(window.location.hash);
        }
        window.addEventListener("hashchange", () => {
            controller.load_state_from_hashfrag(window.location.hash);
        });

        if (!this.small_screen)
            this.inputbox.focus();
    }

    clear() {
        this.expr.clear();
        this.stack.clear();
        this.clear_error();
        this.inputbox.value = "";
        if (!this.small_screen)
            this.inputbox.focus();
    }

    // Load evaluator state from the hash frag.
    load_state_from_hashfrag(frag) {
        this.clear();
        this.pause();
        this.parse(decodeURIComponent(frag.substring(1)));
    }

    // Parse the input box when enter is pressed.
    parse(cmd) {
        let parsed_ops = [];

        try {
            // Allow ";" to separate multiple operations.
            let ops = cmd.split(";");
            while (ops.length > 0) {
                let op = ops.shift().trim();
                if (!op)
                    continue;
                if (op.startsWith("@")) {
                    this.parse_live_cmd(op.split(/\s+/));
                } else {
                    let parsed_op = parse_dwarf_opcode(op);
                    if (parsed_op)
                        parsed_ops.push(parsed_op);
                }
            }
            this.inputbox.value = "";
        }
        catch (err) {
            this.show_error(err);
            console.log(err);
            return;
        }

        // After the entire input has been parsed successfully,
        // add the operations to the expression.
        parsed_ops.forEach((op) => {
            this.expr.append(op);
        });

        this.update_permalink();

        // If live evaluation is turned on, evaluate the expression.
        if (this.live_evaluation)
            this.run();
    }

    // Add implicit DW_OP_push_object_address.
    add_implicit_push() {
        this.clear_error();
        if (!this.expr.add_implicit_push())
            this.implpush_button.checked = false;
    }

    // Add implicit DW_OP_push_object_address.
    remove_implicit_push() {
        this.clear_error();
        if (!this.expr.remove_implicit_push())
            this.implpush_button.checked = true;
    }

    // Resume live evaluation.
    resume() {
        this.live_evaluation = true;
        this.run_button.classList.add("on");
        this.run();
    }

    // Pause live evaluation.
    pause() {
        this.live_evaluation = false;
        this.run_button.classList.remove("on");
    }

    // Run until paused.
    async run() {
        while (this.live_evaluation) {
            if (!this.step_forward())
                break;
            await delay(125);
        }
    }

    // Rewind evaluation to the start.
    rewind() {
        this.clear_error();
        this.expr.rewind(this.stack);
        if (!this.expr.at_end())
            this.pause();
    }

    // Step backward one operation.
    step_backward() {
        this.clear_error();
        this.expr.step_backward(this.stack);
        if (!this.expr.at_end())
            this.pause();
    }

    // Step forward one operation.
    step_forward() {
        this.clear_error();
        let r = false;
        try {
            r = this.expr.step_forward(this.stack);
        }
        catch (err) {
            this.show_error(err);
            console.log(err);
            this.pause();
        }
        if (this.expr.at_end()) {
            this.live_evaluation = true;
            this.run_button.classList.add("on");
        }
        return r;
    }

    parse_live_cmd(tokens) {
        let opcode = tokens.shift();
        switch (opcode) {
            case "@pmodel":
                context.set_composite_model("p");
                break;
            case "@mmodel":
                context.set_composite_model("m");
                break;
            default:
                throw `${opcode}: unknown opcode`;
        }
    }

    update_permalink() {
        this.permalink.href = "#" + encodeURIComponent(this.expr.hash());
    }

    // Edit the previous operation.
    edit_prev_op() {
        this.clear_error();
        let prev = this.expr.edit_prev_op(this.stack);
        if (prev !== null) {
            this.inputbox.value = prev.canonical_op;
            if (this.expr.at_end()) {
                this.live_evaluation = true;
                this.run_button.classList.add("on");
            }
        }
    }

    // Display any errors during parsing and evaluation.
    show_error(err) {
        this.error_p.innerHTML = err;
    }

    // Display notes.
    show_note(note) {
        this.note_p.innerHTML = note;
    }

    // Clear the error message and note.
    clear_error() {
        this.error_p.innerHTML = "";
        this.note_p.innerHTML = "";
    }
}

// Class Context manages the context for expression evaluation.
// Includes memory, registers, current object.

const GR_WIDTH = 32;
const FR_WIDTH = 80;
const VR_WIDTH = GR_WIDTH * 8;
const MAX_ADDR = 0x8000000;

class Context {
    constructor() {
        this.expr_class = "loc";
        this.composite_model = "p";
    }

    set_expr_class(expr_class) {
        this.expr_class = expr_class;
    }

    set_composite_model(model) {
        this.composite_model = model;
    }

    register_width(reg) {
        if (reg.startsWith("v"))
            return VR_WIDTH;
        if (reg.startsWith("f"))
            return FR_WIDTH;
        return GR_WIDTH;
    }
}

// Delay for t microseconds.
async function delay(t) {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve();
    }, t);
  });
}
