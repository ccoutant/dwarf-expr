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

const CLASS_locexpr = 0;
const CLASS_valexpr = 1;
const IMPLICIT_PUSH = 2;

const dwarf_attribute_class = {
    "DW_AT_location":               CLASS_locexpr,
    "DW_AT_data_location":          CLASS_locexpr,
    "DW_AT_data_member_location":   CLASS_locexpr + IMPLICIT_PUSH,
    "DW_AT_vtable_location":        CLASS_locexpr + IMPLICIT_PUSH,
    "DW_AT_string_length":          CLASS_locexpr,
    "DW_AT_dwarf_procedure":        CLASS_locexpr,
    "DW_AT_bit_size":               CLASS_valexpr,
    "DW_AT_byte_size":              CLASS_valexpr,
    "DW_AT_lower_bound":            CLASS_valexpr,
    "DW_AT_upper_bound":            CLASS_valexpr,
    "DW_AT_bit_stride":             CLASS_valexpr,
    "DW_AT_byte_stride":            CLASS_valexpr,
    "DW_AT_count":                  CLASS_valexpr,
    "DW_AT_allocated":              CLASS_valexpr,
};

// Class Controller handles the input box and top-level logic.

class Controller {
    constructor(inputbox, eview, sview, cview) {
        this.inputbox = inputbox;
        this.eview = eview;
        this.sview = sview;
        this.cview = cview;
        this.error_p = document.getElementById("error");
        this.note_p = document.getElementById("note");
        this.run_button = document.getElementById("runbutton");
        this.attr_selector = document.getElementById("atselector");
        this.pmodel_button = document.getElementById("pmodel");
        this.mmodel_button = document.getElementById("mmodel");
        this.permalink = document.getElementById("permalink");
        this.save_dialog = document.getElementById("savedialog");

        context = new Context(cview);
        this.stack = new Stack(sview);
        this.expr = new Expr(eview, this.stack);
        this.control_key_pressed = false;
        this.attribute = this.attr_selector.value;
        this.implicit_push = false;
        this.live_evaluation = true;
        this.save_dialog_active = false;

        let has_touch = "ontouchend" in document;
        this.small_screen = has_touch && window.matchMedia("(height < 1024px)").matches;

        this.init();
    }

    init() {
        let controller = this;
        let inputbox = this.inputbox;

        // Handle keyboard input, and parse the input when
        // the Enter key is pressed.
        document.addEventListener("keydown", (e) => {
            if (e.key == "Control") {
                controller.control_key_pressed = true;
            } else if (e.key == "Escape") {
                if (controller.save_dialog_active)
                    controller.dismiss_save_dialog();
                else
                    controller.hide_popups();
            } else if (e.key == "ArrowUp" && !this.save_dialog_active) {
                e.preventDefault();
                controller.step_backward();
            } else if (e.key == "ArrowDown" && !this.save_dialog_active) {
                e.preventDefault();
                controller.step_forward();
            }
        });
        document.addEventListener("keyup", (e) => {
            if (e.key == "Control") {
                controller.control_key_pressed = false;
            }
        });
        inputbox.addEventListener("keydown", (e) => {
            // console.log(e.key);
            this.clear_error();
            if (e.key == "Enter") {
                e.preventDefault();
                controller.parse(inputbox.value);
            } else if (controller.control_key_pressed) {
                e.preventDefault();
            } else if (e.key == "Backspace" && inputbox.value == "") {
                e.preventDefault();
                controller.edit_prev_op();
            }
        });

        // Set up the attribute selector.
        this.attr_selector.addEventListener("change", () => {
            let attr = controller.attr_selector.value;
            controller.update_attribute(attr);
        });

        // Set up the composite model radio buttons.
        this.pmodel_button.addEventListener("click", () => {
            if (controller.pmodel_button.checked)
                context.set_composite_model("p");
            controller.update_permalink();
            if (!controller.small_screen)
                inputbox.focus();
        });
        this.mmodel_button.addEventListener("click", () => {
            if (controller.mmodel_button.checked)
                context.set_composite_model("m");
            controller.update_permalink();
            if (!controller.small_screen)
                inputbox.focus();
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
            if (!controller.small_screen)
                inputbox.focus();
        });

        // Set up the Step Backward button.
        let back_button = document.getElementById("backbutton");
        back_button.addEventListener("click", () => {
            controller.step_backward();
            if (!controller.small_screen)
                inputbox.focus();
        });

        // Set up the Step Forward button.
        let fwd_button = document.getElementById("fwdbutton");
        fwd_button.addEventListener("click", () => {
            controller.step_forward();
            if (!controller.small_screen)
                inputbox.focus();
        });

        // Set up the Save button.
        let save_button = document.getElementById("savebutton");
        save_button.addEventListener("click", () => {
            controller.show_save_dialog();
        });

        // Set up the save dialog Cancel button.
        let cancelsave_button = document.getElementById("cancelsavebutton");
        cancelsave_button.addEventListener("click", () => {
            controller.dismiss_save_dialog();
        });

        // Set up the save dialog confirm Save button.
        let confirmsave_button = document.getElementById("confirmsavebutton");
        confirmsave_button.addEventListener("click", () => {
            controller.save_expression();
        });

        // Set up the Clear button.
        let clear_button = document.getElementById("clearbutton");
        clear_button.addEventListener("click", () => {
            controller.clear();
        });

        // Set up the Help button.
        let help_button = document.getElementById("helpbutton");
        help_button.addEventListener("click", () => {
            controller.help();
        });
        let helpbox = document.getElementById("help");
        /*
        helpbox.addEventListener("click", (e) => {
            e.preventDefault();
        });
        */
        let uls = helpbox.getElementsByTagName("ul");
        for (let i = 0; i < uls.length; i++) {
            let ul = uls.item(i);
            if (ul.children.length > 5)
                ul.classList.add("twocol");
        }

        // Set up the Context button.
        let context_button = document.getElementById("contextbutton");
        context_button.addEventListener("click", () => {
            controller.cview.show();
        });

        /*
        let contextbox = document.getElementById("contextbox");
        contextbox.addEventListener("click", (e) => {
            e.preventDefault();
            e.stopPropagation();
        });
        */

        // Set up dismiss controls for popups.
        let dismissboxes = document.getElementsByClassName("dismiss");
        for (let i = 0; i < dismissboxes.length; i++) {
            let box = dismissboxes.item(i);
            box.addEventListener("click", () => {
                controller.hide_popups();
            });
        }

        /*
        // Capture clicks anywhere in the evaluation area.
        let container = document.getElementsByClassName("exprstackcontainer").item(0);
        container.addEventListener("click", () => {
            controller.hide_popups();
            if (!controller.small_screen)
                inputbox.focus();
        });
        */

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
        this.update_permalink();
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
                let parsed_op = parse_dwarf_opcode(op);
                if (parsed_op)
                    parsed_ops.push(parsed_op);
            }
            this.inputbox.value = "";
        }
        catch (err) {
            this.show_error(err);
            console.log(err);
            return;
        }

        // After the entire input has been parsed successfully,
        // add the operations to the expression and execute
        // any live commands.
        parsed_ops.forEach((op) => {
            if (op.opclass == LIVEOP)
                this.execute_live_op(op);
            else
                this.expr.append(op);
        });

        this.update_permalink();

        // If live evaluation is turned on, evaluate the expression.
        if (this.live_evaluation)
            this.run();
    }

    // Update the selected attribute.
    update_attribute(attr) {
        this.clear_error();
        if (!attr in dwarf_attribute_class)
            return false;
        this.attribute = attr;
        let atclass = dwarf_attribute_class[this.attribute];
        if (atclass & IMPLICIT_PUSH)
            this.add_implicit_push();
        else
            this.remove_implicit_push();
        if ((atclass & !IMPLICIT_PUSH) == CLASS_locexpr)
            context.set_expr_class("loc");
        else
            context.set_expr_class("val");
        this.update_permalink();
        if (!this.small_screen)
            inputbox.focus();
        return true;
    }

    // Update the attribute selector.
    update_attribute_selector(attr) {
        let opts = this.attr_selector.getElementsByTagName("option");
        for (let i = 0; i < opts.length; i++) {
            let opt = opts.item(i);
            if (opt.value == attr) {
                opt.selected = true;
                return true;
            }
        }
        return false;
    }

    // Add implicit DW_OP_push_object_address.
    add_implicit_push() {
        if (!this.implicit_push)
            this.expr.add_implicit_push();
        this.implicit_push = true;
    }

    // Add implicit DW_OP_push_object_address.
    remove_implicit_push() {
        if (this.implicit_push)
            this.expr.remove_implicit_push();
        this.implicit_push = false;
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
        this.expr.rewind();
        if (!this.expr.at_end())
            this.pause();
    }

    // Step backward one operation.
    step_backward() {
        this.clear_error();
        this.expr.step_backward();
        if (!this.expr.at_end())
            this.pause();
    }

    // Step forward one operation.
    step_forward() {
        this.clear_error();
        let r = false;
        try {
            r = this.expr.step_forward();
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

    execute_live_op(op) {
        switch (op.opcode) {
            case "pmodel":
                this.pmodel_button.checked = true;
                context.set_composite_model("p");
                break;
            case "mmodel":
                this.mmodel_button.checked = true;
                context.set_composite_model("m");
                break;
            case "attribute":
                if (!this.update_attribute(op.parms[0]))
                    throw `${op.opcode}: unsupported attribute ${op.parms[0]}`;
                this.update_attribute(this.attribute);
                this.update_attribute_selector(this.attribute);
                break;
            case "struct_type":
            case "array_type":
                context.add_type(op.opcode, op.parms[0]);
                break;
            case "member":
                context.add_member(op.parms[0], op.parms[1], op.parms[2]);
                break;
            case "variable":
                context.add_variable(op.parms[0], op.parms[1]);
                break;
            default:
                throw `${op.opcode}: unknown opcode`;
        }
    }

    update_permalink() {
        let liveops = "";
        liveops += "attribute " + this.attribute + ";";
        liveops += (context.composite_model == "p") ? "pmodel;" : "mmodel;";
        this.permalink.href = "#" + encodeURIComponent(liveops + this.expr.hash());
    }

    // Edit the previous operation.
    edit_prev_op() {
        this.clear_error();
        let prev = this.expr.edit_prev_op();
        if (prev !== null) {
            this.inputbox.value = prev.canonical_op;
            if (this.expr.at_end()) {
                this.live_evaluation = true;
                this.run_button.classList.add("on");
            }
        }
    }

    // Show the save dialog.
    show_save_dialog() {
        this.save_dialog.classList.add("show");
        let tgt_attr = document.getElementById("targetattribute");
        tgt_attr.innerHTML = this.attribute;
        let tgt_die_box = document.getElementById("targetdie");
        tgt_die_box.value = context.current_die;
        tgt_die_box.focus();
        this.save_dialog_active = true;
    }

    // Save the expression as an attribute of a type or data object.
    save_expression() {
        let tgt_die_box = document.getElementById("targetdie");
        context.save_expression(this.expr, tgt_die_box.value, this.attribute);
        this.dismiss_save_dialog();
        if (!this.small_screen)
            this.inputbox.focus();
    }

    // Dismiss the save dialog.
    dismiss_save_dialog() {
        this.save_dialog.classList.remove("show");
        this.save_dialog_active = false;
        if (!this.small_screen)
            this.inputbox.focus();
    }

    // Show help box.
    help() {
        let helpbox = document.getElementById("help");
        helpbox.classList.add("show");
    }

    hide_popups() {
        let helpbox = document.getElementById("help");
        helpbox.classList.remove("show");
        this.cview.hide();
        if (!this.small_screen)
            this.inputbox.focus();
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

const BIG_ENDIAN = 1;
const LITTLE_ENDIAN = 2;

const BITS_PER_BYTE = 8;

const GR_WIDTH = 32;                    // Width of a general register (in bits)
const FR_WIDTH = 64;                    // Width of a fp register
const VR_WIDTH = GR_WIDTH * 8;          // Width of vector register (8 GR-size elements)

const MAX_ADDR = 0x8000000;             // Size of an address space (in bytes)
const CACHE_LINE_SIZE = VR_WIDTH / BITS_PER_BYTE;
                                        // Size of a cache line in storage (in bytes)

const THREAD_POINTER = 0x7000;          // Arbitrary value of the thread pointer
const FRAME_BASE = 0x8000;              // Arbitrary value of the frame base

class Context {
    constructor(cview) {
        this.cview = cview;
        this.expr_class = "loc";        // locexpr or valexpr?
        this.composite_model = "p";     // pieces model or mappings model
        this.current_object_location = null;
        this.current_lane = 0;
        this.current_die = "";
        this.thread_pointer = THREAD_POINTER;
        this.current_frame_base = FRAME_BASE;
        this.byte_order = BIG_ENDIAN;
        this.aspaces = [
            new_storage("aspace 0", MAX_ADDR, this.byte_order),
            new_storage("aspace 1", MAX_ADDR, this.byte_order)
        ];
        this.registers = { };
        this.variables = { };
        this.types = { };
        this.procedures = { };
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

    mem_fetch_int(aspace, addr, bit_offset, nbits) {
        if (aspace < 0 || aspace >= this.aspaces.length)
            throw `address space ${aspace} not implemented`;
        let storage = this.aspaces[aspace];
        return storage.fetch_int(addr, bit_offset, nbits);
    }

    mem_fetch_float(aspace, addr, bit_offset, nbits) {
        if (aspace < 0 || aspace >= this.aspaces.length)
            throw `address space ${aspace} not implemented`;
        let storage = this.aspaces[aspace];
        return storage.fetch_float(addr, bit_offset, nbits);
    }

    mem_store_int(aspace, addr, bit_offset, nbits, source) {
        if (aspace < 0 || aspace >= this.aspaces.length)
            throw `address space ${aspace} not implemented`;
        let storage = this.aspaces[aspace];
        storage.store_int(addr, bit_offset, nbits, source);
    }

    mem_store_float(aspace, addr, bit_offset, nbits, source) {
        if (aspace < 0 || aspace >= this.aspaces.length)
            throw `address space ${aspace} not implemented`;
        let storage = this.aspaces[aspace];
        storage.store_float(addr, bit_offset, nbits, source);
    }

    reg_fetch_int(reg, bit_offset, nbits) {
        if (!(reg in this.registers)) {
            this.registers[reg] = new_storage(reg, this.register_width(reg) / BITS_PER_BYTE, this.byte_order);
        }
        return this.registers[reg].fetch_int(0, bit_offset, nbits);
    }

    reg_fetch_float(reg, bit_offset, nbits) {
        if (!(reg in this.registers)) {
            this.registers[reg] = new_storage(reg, this.register_width(reg) / BITS_PER_BYTE, this.byte_order);
        }
        return this.registers[reg].fetch_float(0, bit_offset, nbits);
    }

    reg_store_int(reg, bit_offset, nbits, source) {
        if (!(reg in this.registers)) {
            this.registers[reg] = new_storage(reg, this.register_width(reg) / BITS_PER_BYTE, this.byte_order);
        }
        this.registers[reg].store_int(0, bit_offset, nbits, source);
    }

    reg_store_float(reg, bit_offset, nbits, source) {
        if (!(reg in this.registers)) {
            this.registers[reg] = new_storage(reg, this.register_width(reg) / BITS_PER_BYTE, this.byte_order);
        }
        this.registers[reg].store_float(0, bit_offset, nbits, source);
    }

    reg_dump() {
        let regs = Object.keys(this.registers).sort();
        let txt = "";
        regs.forEach((reg) => {
            txt += this.registers[reg].reg_dump() + "\n";
        });
        return txt;
    }

    add_type(tag, name) {
        if (!(name in this.types)) {
            this.types[name] = new DIE(tag, name);
        }
        this.current_die = name;
    }

    add_member(parent, member_name, member_type) {
        if (!(parent in this.types)) {
            this.new_type("struct_type", parent);
        }
        let parent_die = this.types[parent];
        if (parent_die.tag != "struct_type")
            throw `Can't add member to ${parent.tag}`;
        let die = new DIE("member", member_name);
        die.type = member_type;
        parent_die.add_child(die);
        this.current_die = parent + "." + member_name;
    }

    add_variable(name, type) {
        if (!(name in this.variables)) {
            this.variables[name] = new DIE("variable", name);
        }
        let var_die = this.variables[name];
        var_die.type = type;
        this.current_die = name;
    }

    save_expression(expr, target, attr) {
        let die;
        if (attr == "dwarf_procedure") {
            if (!(target in this.procedures))
                this.procedures[target] = new DIE("dwarf_procedure", target);
            die = this.procedures[target];
        } else {
            let m = target.match("(.*)\\.(.*)");
            if (m) {
                if (!(m[1] in this.types))
                    this.add_type("struct_type", m[1]);
                die = this.types[m[1]];
                if (!(m[2] in die.children))
                    this.add_member(m[1], m[2], "int");
                die = die.children[m[2]];
            } else {
                if (!(target in this.variables))
                    this.add_variable(target, "int");
                die = this.variables[target];
            }
        }
        die.attributes[attr] = expr;
    }
}

class DIE {
    constructor(tag, name) {
        this.tag = tag;
        this.name = name;
        this.type = null;
        this.attributes = { };
        this.children = { };
    }

    set_attribute(attr, value) {
        this.attributes[attr] = value;
    }

    add_child(die) {
        this.children[die.name] = die;
    }

    render() {
        let li = document.createElement("li");
        let txt = `DW_TAG_${this.tag} ${this.name}`;
        if (this.type)
            txt += ` (type ${this.type})`;
        li.appendChild(document.createTextNode(txt));
        let akeys = Object.keys(this.attributes).sort();
        if (akeys.length > 0) {
            let ul = document.createElement("ul");
            ul.classList.add("attributes");
            for (let i = 0; i < akeys.length; i++) {
                let attr = akeys[i];
                let expr = this.attributes[attr];
                let li2 = document.createElement("li");
                txt = `${attr}: ${expr.display()}`
                li2.appendChild(document.createTextNode(txt));
                ul.appendChild(li2);
            }
            li.appendChild(ul);
        }
        let ckeys = Object.keys(this.children).sort();
        if (ckeys.length > 0) {
            let ul = document.createElement("ul");
            for (let i = 0; i < ckeys.length; i++) {
                let cname = ckeys[i];
                let die = this.children[cname];
                ul.appendChild(die.render());
            }
            li.appendChild(ul);
        }
        return li;
    }
}

class ContextView {
    constructor(cdiv) {
        this.cdiv = cdiv;
    }

    render() {
        let contentsdiv = this.cdiv.getElementsByClassName("popupcontents").item(0);
        while (contentsdiv.firstChild !== null)
            contentsdiv.removeChild(contentsdiv.firstChild);
        let h2 = document.createElement("h2");
        h2.appendChild(document.createTextNode("Registers"));
        contentsdiv.appendChild(h2);
        let pre = document.createElement("pre");
        pre.appendChild(document.createTextNode(context.reg_dump()));
        contentsdiv.appendChild(pre);
        for (let i = 0; i < context.aspaces.length; i++) {
            let aspace = context.aspaces[i];
            h2 = document.createElement("h2");
            h2.appendChild(document.createTextNode("Memory (" + aspace.name + ")"));
            contentsdiv.appendChild(h2);
            pre = document.createElement("pre");
            pre.appendChild(document.createTextNode(aspace.mem_dump()));
            contentsdiv.appendChild(pre);
        }
        let tkeys = Object.keys(context.types).sort();
        if (tkeys.length > 0) {
            h2 = document.createElement("h2");
            h2.appendChild(document.createTextNode("Types"));
            contentsdiv.appendChild(h2);
            let ul = document.createElement("ul");
            for (let i = 0; i < tkeys.length; i++) {
                let die = context.types[tkeys[i]];
                ul.appendChild(die.render());
            }
            contentsdiv.appendChild(ul);
        }
        let vkeys = Object.keys(context.variables).sort();
        if (vkeys.length > 0) {
            h2 = document.createElement("h2");
            h2.appendChild(document.createTextNode("Variables"));
            contentsdiv.appendChild(h2);
            let ul = document.createElement("ul");
            for (let i = 0; i < vkeys.length; i++) {
                let die = context.variables[vkeys[i]];
                ul.appendChild(die.render());
            }
            contentsdiv.appendChild(ul);
        }
        let pkeys = Object.keys(context.procedures).sort();
        if (pkeys.length > 0) {
            h2 = document.createElement("h2");
            h2.appendChild(document.createTextNode("Procedures"));
            contentsdiv.appendChild(h2);
            let ul = document.createElement("ul");
            for (let i = 0; i < pkeys.length; i++) {
                let die = context.procedures[pkeys[i]];
                ul.appendChild(die.render());
            }
            contentsdiv.appendChild(ul);
        }
    }

    show() {
        this.render();
        this.cdiv.classList.add("show");
    }

    hide() {
        this.cdiv.classList.remove("show");
    }
}

function new_storage(name, size, endian) {
    if (endian == BIG_ENDIAN)
        return new BigEndianStorage(name, size);
    else
        return new LittleEndianStorage(name, size);
}

class Storage {
    constructor(name, size) {
        this.name = name;
        this.size = size;
        this.cache_line_size = Math.min(size, CACHE_LINE_SIZE);
        this.storage = { };
    }

    get_cache_line(cache_line_index) {
        if (!(cache_line_index in this.storage)) {
            this.storage[cache_line_index] = new ArrayBuffer(this.cache_line_size);
        }
        return this.storage[cache_line_index];
    }

    reg_dump() {
        let view = new DataView(this.get_cache_line(0), 0);
        return this.name.padStart(8) + ": " + this.dump_line(view);
    }

    mem_dump() {
        let txt = "";
        let lines = Object.keys(this.storage).sort();
        let last = -1;
        for (let i = 0; i < lines.length; i++) {
            let index = lines[i];
            let addr = index * CACHE_LINE_SIZE;
            let lineview = new DataView(this.storage[index], 0);
            if (last >= 0 && last + 1 < index)
                txt += "...\n";
            txt += addr.toString(16).padStart(8, "0") + ": ";
            txt += this.dump_line(lineview) + "\n";
            last = index;
        }
        return txt;
    }

    dump_line(view) {
        let txt = "";
        for (let i = 0; i < view.byteLength; i++) {
            if (i % 4 == 0)
                txt += " ";
            txt += view.getUint8(i).toString(16).padStart(2, "0");
        }
        return txt;
    }
}

class BigEndianStorage extends Storage {
    constructor(name, size) {
        super(name, size);
    }

    fetch_int(byte_offset, bit_offset, nbits) {
        if (nbits > 4 * BITS_PER_BYTE)
            throw "integers larger than 32 bits not supported";
        return this.fetch(byte_offset, bit_offset, nbits).getUint32(4);
    }

    fetch_float(byte_offset, bit_offset, nbits) {
        let dview = this.fetch(byte_offset, bit_offset, nbits);
        if (nbits == 32)
            return dview.getFloat32(4);
        else if (nbits == 64)
            return dview.getFloat64(0);
        else
            throw "floats must be 32 or 64 bits";
    }

    fetch(byte_offset, bit_offset, nbits) {
        if (byte_offset < 0 || bit_offset < 0)
            throw "storage offset cannot be negative";

        if (bit_offset > BITS_PER_BYTE) {
            byte_offset += Math.floor(bit_offset / BITS_PER_BYTE);
            bit_offset = bit_offset % BITS_PER_BYTE;
        }

        let dview = new DataView(new ArrayBuffer(8));
        let dview_offset = 8 - Math.floor((nbits + 7) / BITS_PER_BYTE);

        let sview = new ViewStorageWrapper(this);
        let bitstream = new BigEndianBitStream(sview, byte_offset, bit_offset);

        // Assemble bytes from bitstream into dview.
        let odd_bits = nbits % BITS_PER_BYTE;
        if (odd_bits > 0) {
            // Fetch first partial byte.
            let bits = bitstream.read_bits(odd_bits);
            console.log(`first ${odd_bits} bits: ${bits.toString(16)}`);
            dview.setUint8(dview_offset, bits);
            dview_offset += 1;
            nbits -= odd_bits;
        }
        while (nbits > 0) {
            let byte = bitstream.read_bits(BITS_PER_BYTE);
            console.log(`next byte: ${byte.toString(16)}`);
            dview.setUint8(dview_offset, byte);
            dview_offset += 1;
            nbits -= BITS_PER_BYTE;
        }
        return dview;
    }

    store_int(byte_offset, bit_offset, nbits, source) {
        if (nbits > 4 * BITS_PER_BYTE)
            throw "integers larger than 32 bits not supported";
        let sview = new DataView(new ArrayBuffer(8));
        sview.setUint32(4, source);
        this.store(byte_offset, bit_offset, nbits, sview);
    }

    store_float(byte_offset, bit_offset, nbits, source) {
        let sview = new DataView(new ArrayBuffer(8));
        if (nbits == 32)
            sview.setFloat32(4, source);
        else if (nbits == 64)
            sview.setFloat64(0, source);
        else
            throw "floats must be 32 or 64 bits";
        this.store(byte_offset, bit_offset, nbits, sview);
    }

    store(byte_offset, bit_offset, nbits, sview) {
        if (byte_offset < 0 || bit_offset < 0)
            throw "storage offset cannot be negative";

        if (bit_offset > BITS_PER_BYTE) {
            byte_offset += Math.floor(bit_offset / BITS_PER_BYTE);
            bit_offset = bit_offset % BITS_PER_BYTE;
        }

        // Put the source value into a byte array.
        let sview_offset = 8 - Math.floor((nbits + 7) / BITS_PER_BYTE);

        let bitstream = new BigEndianBitStream(sview, 0, 64 - nbits);

        let dview = new ViewStorageWrapper(this);
        let dview_offset = byte_offset;

        // Assemble bytes from bitstream into dview.
        let odd_bits = 8 - (bit_offset % BITS_PER_BYTE);
        if (odd_bits > 0) {
            // Fetch first partial byte.
            let bits = bitstream.read_bits(odd_bits);
            console.log(`first ${odd_bits} bits: ${bits.toString(16)}`);
            let oldval = dview.getUint8(dview_offset);
            let mask = 0xff << odd_bits;
            if (nbits >= odd_bits) {
                nbits -= odd_bits;
            } else {
                bits = bits << (odd_bits - nbits);
                mask |= ((1 << odd_bits) - 1);
                nbits = 0;
            }
            bits |= (oldval & mask);
            dview.setUint8(dview_offset, bits);
            dview_offset += 1;
        }
        while (nbits >= BITS_PER_BYTE) {
            // Copy whole bytes.
            let byte = bitstream.read_bits(BITS_PER_BYTE);
            console.log(`next byte: ${byte.toString(16)}`);
            dview.setUint8(dview_offset, byte);
            dview_offset += 1;
            nbits -= BITS_PER_BYTE;
        }
        if (nbits > 0) {
            // Last partial byte.
            let bits = bitstream.read_bits(BITS_PER_BYTE);
            console.log(`last ${nbits} bits: ${bits.toString(16)}`);
            let oldval = dview.getUint8(dview_offset);
            let mask = 0xff >>> nbits;
            bits |= (oldval & mask);
            dview.setUint8(dview_offset, bits);
        }
    }
}

class ViewStorageWrapper {
    constructor(storage) {
        this.storage = storage;
        this.line_index = -1;
        this.view = null;
        this.view_base = null;
    }

    setUint8(offset, val) {
        let line_index = Math.floor(offset / CACHE_LINE_SIZE);
        if (line_index != this.line_index) {
            this.line_index = line_index;
            let line = this.storage.get_cache_line(line_index);
            this.view = new DataView(line);
            this.view_base = this.line_index * CACHE_LINE_SIZE;
        }
        this.view.setUint8(offset - this.view_base, val);
    }

    getUint8(offset) {
        let line_index = Math.floor(offset / CACHE_LINE_SIZE);
        if (line_index != this.line_index) {
            this.line_index = line_index;
            let line = this.storage.get_cache_line(line_index);
            this.view = new DataView(line);
            this.view_base = this.line_index * CACHE_LINE_SIZE;
        }
        return this.view.getUint8(offset - this.view_base);
    }
}

class BigEndianBitStream {
    constructor(view, byte_offset, bit_offset) {
        this.view = view;
        byte_offset += Math.floor(bit_offset / BITS_PER_BYTE);
        bit_offset = bit_offset % BITS_PER_BYTE;
        this.byte_offset = byte_offset;
        this.cbyte = this.view.getUint8(this.byte_offset) << bit_offset;
        this.bits_avail = BITS_PER_BYTE - bit_offset;
    }

    read_bits(nbits) {
        let bits = this.cbyte;
        if (nbits <= this.bits_avail) {
            bits = bits << nbits;
            this.cbyte = bits & 0xff;
            bits = bits >>> BITS_PER_BYTE;
            this.bits_avail -= nbits;
        }
        else {
            this.byte_offset += 1;
            let nextbyte = this.view.getUint8(this.byte_offset);
            bits = (bits << this.bits_avail) | nextbyte;
            bits = bits << (nbits - this.bits_avail);
            this.cbyte = bits & 0xff;
            bits = bits >>> BITS_PER_BYTE;
            this.bits_avail += BITS_PER_BYTE - nbits;
        }
        return bits & ((1 << nbits) - 1);
    }
}

class LittleEndianStorage extends Storage {
    constructor(name, size) {
        super(name, size);
    }

    fetch(byte_offset, bit_offset, nbits) {
    }

    store(byte_offset, bit_offset, nbits, source) {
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
