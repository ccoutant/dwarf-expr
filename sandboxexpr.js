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

// Operation classes
const UNIMPOP = 0;          // Unimplemented operations
const STACKOP = 1;          // Stack operations
const LITOP = 2;            // Literal and constant operations
const UNARYOP = 3;          // Unary arithmetic operations
const BINARYOP = 4;         // Binary arithmetic operations
const CONVERTOP = 5;        // Type conversion operations
const LOCATIONOP = 6;       // Location operations
const IMPLICITOP = 7;       // Implicit operations
const COMPOSITEOP = 8;      // Composite operations
const DEREFOP = 9;          // Dereferencing operations
const REGVALOP = 10;        // Register value operations
const CONTEXTOP = 11;       // Context query operations
const FLOWOP = 12;          // Control flow operations
const SIMOP = 13;           // Simulator operations (for simulator only)
const LIVEOP = 14;          // Live operations (for simulator only)

// map operation name to [class, operand_types, alias]
const dwarf_operations = {
    "dup":                      [ STACKOP, "" ],
    "drop":                     [ STACKOP, "" ],
    "pick":                     [ STACKOP, "i" ],
    "over":                     [ STACKOP, "" ],
    "swap":                     [ STACKOP, "" ],
    "rot":                      [ STACKOP, "" ],
    "nop":                      [ STACKOP, "" ],
    "lit":                      [ LITOP, "i" ],
    "const1u":                  [ LITOP, "i", "constu" ],
    "const2u":                  [ LITOP, "i", "constu" ],
    "const4u":                  [ LITOP, "i", "constu" ],
    "const8u":                  [ LITOP, "i", "constu" ],
    "const1s":                  [ LITOP, "i", "consts" ],
    "const2s":                  [ LITOP, "i", "consts" ],
    "const4s":                  [ LITOP, "i", "consts" ],
    "const8s":                  [ LITOP, "i", "consts" ],
    "constu":                   [ LITOP, "i" ],
    "consts":                   [ LITOP, "i" ],
    "constx":                   [ UNIMPOP, "i" ],
    "const_type":               [ LITOP, "nt" ],
    "abs":                      [ UNARYOP, "" ],
    "neg":                      [ UNARYOP, "" ],
    "not":                      [ UNARYOP, "" ],
    "and":                      [ BINARYOP, "" ],
    "div":                      [ BINARYOP, "" ],
    "minus":                    [ BINARYOP, "" ],
    "mod_trunc":                [ BINARYOP, "" ],
    "mod_floor":                [ BINARYOP, "" ],
    "mul":                      [ BINARYOP, "" ],
    "or":                       [ BINARYOP, "" ],
    "plus":                     [ BINARYOP, "" ],
    "shl":                      [ BINARYOP, "" ],
    "shr":                      [ BINARYOP, "" ],
    "shra":                     [ BINARYOP, "" ],
    "xor":                      [ BINARYOP, "" ],
    "plus_uconst":              [ UNARYOP, "i" ],
    "convert":                  [ CONVERTOP, "t" ],
    "reinterpret":              [ CONVERTOP, "t" ],
    "undefined":                [ LOCATIONOP, "" ],
    "undef":                    [ LOCATIONOP, "", "undefined" ],
    "reg":                      [ LOCATIONOP, "r", "reg" ],
    "regx":                     [ LOCATIONOP, "r", "reg" ],
    "addr":                     [ LOCATIONOP, "a" ],
    "addrx":                    [ UNIMPOP, "a" ],
    "mem":                      [ LOCATIONOP, "" ],
    "fbreg":                    [ LOCATIONOP, "i" ],
    "bregx":                    [ LOCATIONOP, "ri", "breg" ],
    "aspace_bregx":             [ LOCATIONOP, "ri", "aspace_breg" ],
    "implicit_value":           [ IMPLICITOP, "i" ],
    "stack_value":              [ IMPLICITOP, "" ],
    "implicit_pointer":         [ IMPLICITOP, "li" ],
    "form_implicit_pointer":    [ IMPLICITOP, "" ],
    "composite":                [ COMPOSITEOP, "" ],
    "piece":                    [ COMPOSITEOP, "i" ],
    "bit_piece":                [ COMPOSITEOP, "ii" ],
    "overlay":                  [ COMPOSITEOP, "" ],
    "bit_overlay":              [ COMPOSITEOP, "" ],
    "offset":                   [ BINARYOP, "" ],
    "bit_offset":               [ BINARYOP, "" ],
    "deref":                    [ DEREFOP, "" ],
    "fetch_ptr":                [ DEREFOP, "", "deref" ],
    "deref_size":               [ DEREFOP, "i" ],
    "deref_bits":               [ DEREFOP, "i" ],
    "deref_type":               [ DEREFOP, "it" ],
    "aspace_deref":             [ DEREFOP, "" ],
    "aspace_deref_size":        [ DEREFOP, "i" ],
    "aspace_deref_type":        [ DEREFOP, "it" ],
    "regval_type":              [ REGVALOP, "rt" ],
    "regval_bits":              [ REGVALOP, "i" ],
    "push_object_location":     [ CONTEXTOP, "" ],
    "form_tls_location":        [ CONTEXTOP, "" ],
    "call_frame_cfa":           [ CONTEXTOP, "" ],
    "push_lane":                [ CONTEXTOP, "" ],
    "le":                       [ BINARYOP, "" ],
    "ge":                       [ BINARYOP, "" ],
    "eq":                       [ BINARYOP, "" ],
    "lt":                       [ BINARYOP, "" ],
    "gt":                       [ BINARYOP, "" ],
    "ne":                       [ BINARYOP, "" ],
    "skip":                     [ FLOWOP, "l" ],
    "bra":                      [ FLOWOP, "l" ],
    "call":                     [ FLOWOP, "l", "call" ],
    "call2":                    [ FLOWOP, "l", "call" ],
    "call4":                    [ FLOWOP, "l", "call" ],
    "call_ref":                 [ FLOWOP, "l", "call" ],
    "entry_value":              [ UNIMPOP, "e" ],
    "store":                    [ SIMOP, "it" ],
    "end":                      [ SIMOP, "" ],
    "pmodel":                   [ LIVEOP, "" ],
    "mmodel":                   [ LIVEOP, "" ],
    "attribute":                [ LIVEOP, "l" ],
    "struct_type":              [ LIVEOP, "l" ],
    "array_type":               [ LIVEOP, "l" ],
    "member":                   [ LIVEOP, "lll" ],
    "variable":                 [ LIVEOP, "ll" ]
};

const dwarf_operation_rewrites = [
    [ /(\d+)/, "lit" ],
    [ /(0x[0-9a-f]+)/, "lit" ],
    [ /([0-9]+\.[0-9e+-]*)/, "const_type", "float" ],
    [ /lit(\d+)/, "lit" ],
    [ /reg(\d+)/, "reg" ],
    [ /(r\d+)/, "reg" ],
    [ /(f\d+)/, "reg" ],
    [ /(v\d+)/, "reg" ],
    [ /breg(\d+)/, "breg" ]
];

const dwarf_binop_aliases = [
    [ "<=", "le" ],
    [ ">=", "ge" ],
    [ "!=", "ne" ],
    [ "&",  "and" ],
    [ "/",  "div" ],
    [ "+",  "plus" ],
    [ "-",  "minus" ],
    [ "%",  "mod_floor" ],
    [ "*",  "mul" ],
    [ "|",  "or"],
    [ "=",  "eq" ],
    [ "<",  "lt" ],
    [ ">",  "gt" ]
];

// Parse a dwarf operation.

function parse_dwarf_opcode(op) {
    // Check for a comment.
    let m = op.match(/^([^#]*)#(.*)/);
    let comment = null;
    if (m) {
        op = m[1].trim();
        comment = m[2].trim();
    }

    let tokens = op.split(/\s+/);
    if (tokens.length < 1)
        return;

    let canonical_op = "";

    // Check for a label.
    let label = null;
    let token = tokens[0];
    m = token.match(/^([a-z0-9$._]+):(.*)$/i);
    if (m) {
        tokens.shift();
        label = m[1];
        if (m[2].trim())
            tokens.unshift(m[2]);
        canonical_op += label + ":";
    }

    let opcode = tokens.shift();
    if (!opcode)
        opcode = "nop";

    // Strip off the optional "DW_OP_" prefix.
    if (opcode.startsWith("DW_OP_"))
        opcode = opcode.substring(6);

    // Rewrite certain abbreviated opcodes (e.g., "1" -> "lit 1").
    for (let i = 0; i < dwarf_operation_rewrites.length; i++) {
        let p = dwarf_operation_rewrites[i];
        let re = new RegExp("^" + p[0].source + "$", "i");
        let m = opcode.match(re);
        if (m) {
            opcode = p[1];
            if (p.length > 2)
                tokens.unshift(p[2]);
            tokens.unshift(m[1]);
            break;
        }
    }

    // Rewrite abbreviated binary ops to the actual opcode name
    // (e.g., "+" -> "plus").
    for (let i = 0; i < dwarf_binop_aliases.length; i++) {
        let p = dwarf_binop_aliases[i];
        if (opcode == p[0]) {
            opcode = p[1];
            break;
        }
    }

    // Lookup the opcode in the operations table.
    let op_tuple = dwarf_operations[opcode.toLowerCase()];
    if (!op_tuple)
        throw `Unknown opcode: "${opcode}"`;

    let opclass = op_tuple[0];

    // Fold similar opcodes into a canonical form.
    // If the tuple has a third entry, that is the canonical form.
    if (op_tuple.length > 2)
        opcode = op_tuple[2];

    canonical_op += opcode;

    // Parse the parameters. The second entry of the tuple encodes
    // the type of each parameter.
    let parm_types = op_tuple[1];
    let parms = [];
    for (let i = 0; i < parm_types.length; i++) {
        if (tokens.length < 1 && parm_types[i] == "t")
            tokens.push("int");
        if (tokens.length < 1)
            throw `Opcode ${opcode} requires ${pluralize(parm_types.length, "parameter")}`;
        let parmstr = tokens.shift();
        let parm = null;
        if (parm_types[i] == "i") {         // Integer
            m = parmstr.match(/^0x([a-f0-9]+)$/i);
            if (m) {
                parm = parseInt(m[1], 16);
            } else {
                m = parmstr.match(/^(-?[0-9]+)$/i);
                if (m)
                    parm = parseInt(m[1], 10);
            }
        } else if (parm_types[i] == "n") {  // Numeric (int or float)
            m = parmstr.match(/^(-?[0-9.e+-]+)$/i);
            if (m)
                parm = parseFloat(m[1]);
        } else if (parm_types[i] == "a") {  // Address
            m = parmstr.match(/^0x([a-f0-9]+)$/i);
            if (m) {
                parm = parseInt(m[1], 16);
            } else {
                m = parmstr.match(/^([0-9]+)$/i);
                if (m)
                    parm = parseInt(m[1], 10);
            }
        } else if (parm_types[i] == "t") {  // Type name
            m = parmstr.match(/^([a-z0-9_]+)$/i);
            if (m)
                parm = m[1];
        } else if (parm_types[i] == "l") {  // Label
            m = parmstr.match(/^([a-z0-9$._]+)$/i);
            if (m)
                parm = m[1];
        } else if (parm_types[i] == "r") {  // Register
            m = parmstr.match(/^([0-9]+)$/i);
            if (m) {
                parm = "r" + m[1];
            } else {
                m = parmstr.match(/^([a-z0-9_]+)$/i);
                if (m)
                    parm = m[1];
            }
        } else {
            throw `Unimplemented operation ${opcode}`;
        }
        if (parm == null)
            throw `Unexpected input: "${parmstr}"`;
        parms.push(parm);
    }

    // Make sure we've consumed the entire string.
    if (tokens.length > 0)
        throw `Too many parameters for ${opcode}: "${tokens.join(" ")}"`;

    if (parms.length > 0)
        canonical_op += " " + parms.join(" ");
    if (comment)
        canonical_op += " # " + comment;

    switch (opclass) {
        case STACKOP:
            return new StackOperation(label, opcode, parms, comment, canonical_op);
        case LITOP:
            return new LitOperation(label, opcode, parms, comment, canonical_op);
        case UNARYOP:
            return new UnaryOperation(label, opcode, parms, comment, canonical_op);
        case BINARYOP:
            return new BinaryOperation(label, opcode, parms, comment, canonical_op);
        case CONVERTOP:
            return new ConvertOperation(label, opcode, parms, comment, canonical_op);
        case LOCATIONOP:
            return new LocationOperation(label, opcode, parms, comment, canonical_op);
        case IMPLICITOP:
            return new ImplicitOperation(label, opcode, parms, comment, canonical_op);
        case COMPOSITEOP:
            return new CompositeOperation(label, opcode, parms, comment, canonical_op);
        case DEREFOP:
            return new DerefOperation(label, opcode, parms, comment, canonical_op);
        case REGVALOP:
            return new RegvalOperation(label, opcode, parms, comment, canonical_op);
        case CONTEXTOP:
            return new ContextOperation(label, opcode, parms, comment, canonical_op);
        case FLOWOP:
            return new FlowOperation(label, opcode, parms, comment, canonical_op);
        case SIMOP:
            return new SimOperation(label, opcode, parms, comment, canonical_op);
        case LIVEOP:
            return new LiveOperation(label, opcode, parms, comment, canonical_op);
        case UNIMPOP:
        default:
            throw `Unimplemented operation ${opcode}`;
    }
}

// Return n plus the singular or plural form of a word.

function pluralize(n, singular) {
    // We only need regular plurals for now...
    let plural = singular + "s";
    if (n == 1)
        return n + " " + singular;
    return n + " " + plural;
}

// Class Operation represents a DWARF operation.
// Several subclasses represent the different classes of opcodes.

class Operation {
    constructor(opclass, label, opcode, parms, comment, canonical_op) {
        this.opclass = opclass;
        this.label = label;
        this.opcode = opcode;
        this.parms = parms;
        this.comment = comment;
        this.canonical_op = canonical_op;
    }

    display() {
        let r = "";
        if (this.label)
            r += this.label + ": ";
        r += this.opcode;
        if (this.parms.length > 0)
            r += " " + this.parms.join(" ");
        return r;
    }
}

class StackOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(STACKOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a, b, c;
        switch (this.opcode) {
            case "dup":
                stack.push(stack.elem(0));
                break;
            case "drop":
                stack.pop();
                break;
            case "pick":
                stack.push(stack.elem(this.parms[0]));
                break;
            case "over":
                stack.push(stack.elem(1));
                break;
            case "swap":
                a = stack.pop();
                b = stack.pop();
                stack.push(a);
                stack.push(b);
                break;
            case "rot":
                a = stack.pop();
                b = stack.pop();
                c = stack.pop();
                stack.push(a);
                stack.push(c);
                stack.push(b);
                break;
            case "nop":
                break;
        }
    }
}

class LitOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(LITOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let t = "int";
        if (this.opcode == "const_type")
            t = this.parms[1];
        let v = new StackValue(this.parms[0], t);
        stack.push(v);
    }
}

class UnaryOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(UNARYOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a = stack.pop().clone();
        if (a.elemkind != "value")
            throw `${this.opcode}: top of stack is not a value`;
        switch (this.opcode) {
            case "abs":
                a.value = Math.abs(a.value);
                break;
            case "neg":
                a.value = -a.value;
                break;
            case "not":
                a.value = (a.value) ? 0 : 1;
                a.type = "int";
                break;
            case "plus_uconst":
                a.value += this.parms[0];
                break;
        }
        stack.push(a);
    }
}

class BinaryOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(BINARYOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a = stack.pop();
        let b = stack.pop();
        let r = b.clone();
        let v;
        if (b.elemkind == "location") {
            switch (this.opcode) {
                case "minus":
                    if (a.elemkind != "value" || a.type != "int")
                        throw `${this.opcode}: second operand must be an integer`;
                    r.add_offset(-a.value);
                    break;
                case "plus":
                case "offset":
                    if (a.elemkind != "value" || a.type != "int")
                        throw `${this.opcode}: second operand must be an integer`;
                    r.add_offset(a.value);
                    break;
                case "bit_offset":
                    if (a.elemkind != "value" || a.type != "int")
                        throw `${this.opcode}: second operand must be an integer`;
                    r.add_bit_offset(a.value);
                    break;
                case "eq":
                    if (a.elemkind != "value" || a.type != "int" || a.value != 0)
                        throw `${this.opcode}: second operand must be 0`;
                    v = (b.is_null()) ? 1 : 0;
                    r = new StackValue(v, "int");
                    break;
                case "ne":
                    if (a.elemkind != "value" || a.type != "int" || a.value != 0)
                        throw `${this.opcode}: second operand must be 0`;
                    v = (b.is_null()) ? 0 : 1;
                    r = new StackValue(v, "int");
                    break;
                default:
                    throw `${this.opcode}: stack operands must be values`;
            }
        } else if (a.elemkind == "value" && b.elemkind == "value") {
            if (a.type != b.type)
                throw `${this.opcode}: stack operands must have same type`;
            switch (this.opcode) {
                case "plus":
                    r.value += a.value;
                    break;
                case "minus":
                    r.value -= a.value;
                    break;
                case "mul":
                    r.value *= a.value;
                    break;
                case "div":
                    r.value /= a.value;
                    if (r.type == "int")
                        r.value = Math.floor(r.value);
                    break;
                case "mod_trunc":
                    r.value = b.value - a.value * Math.trunc(b.value / a.value);
                    break;
                case "mod_floor":
                    r.value = b.value - a.value * Math.floor(b.value / a.value);
                    break;
                case "and":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value &= a.value;
                    break;
                case "or":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value |= a.value;
                    break;
                case "shl":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value = b.value << a.value;
                    console.log(`${b.value} << ${a.value} = ${r.value}`);
                    break;
                case "shr":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value = b.value >>> a.value;
                    break;
                case "shra":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value = b.value >> a.value;
                    break;
                case "xor":
                    if (r.type != "int")
                        throw `${this.opcode}: stack operands must be integers`;
                    r.value = b.value ^ a.value;
                    break;
                case "le":
                    r.value = (b.value <= a.value) ? 1 : 0;
                    break;
                case "ge":
                    r.value = (b.value >= a.value) ? 1 : 0;
                    break;
                case "eq":
                    r.value = (b.value == a.value) ? 1 : 0;
                    break;
                case "lt":
                    r.value = (b.value < a.value) ? 1 : 0;
                    break;
                case "gt":
                    r.value = (b.value > a.value) ? 1 : 0;
                    break;
                case "ne":
                    r.value = (b.value != a.value) ? 1 : 0;
                    break;
                case "offset":
                case "bit_offset":
                    throw `${this.opcode}: left operand must be a location`;
            }
        } else {
            throw `${this.opcode}: stack operands must be values`;
        }
        stack.push(r);
    }
}

class ConvertOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(CONVERTOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a = stack.pop().clone();
        if (a.elemkind != "value")
            throw `${this.opcode}: top of stack is not a value`;
        switch (this.opcode) {
            case "convert":
                a.type = this.parms[0];
                break;
            case "reinterpret":
                throw `${this.opcode}: unimplemented`
        }
        stack.push(a);
    }
}

class LocationOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(LOCATIONOP, label, opcode, parms, comment, canonical_op);
    }

    display() {
        if (this.opcode == "addr" && this.parms.length > 0)
            return this.opcode + " 0x" + this.parms[0].toString(16);
        else
            return super.display();
    }

    eval(stack) {
        let addr, aspace;
        switch (this.opcode) {
            case "undefined":
                stack.push(new UndefinedLocation());
                break;
            case "reg":
                stack.push(new RegisterLocation(this.parms[0]));
                break;
            case "addr":
                stack.push(new MemoryLocation(0, this.parms[0]));
                break;
            case "mem":
                addr = stack.pop();
                aspace = stack.pop();
                if (addr.elemkind != "value" || aspace.elemkind != "value")
                    throw `${this.opcode}: stack operands must be integer values`;
                stack.push(new MemoryLocation(aspace.value, addr.value));
                break;
            case "fbreg":
                addr = new MemoryLocation(0, context.current_frame_base);
                addr.add_offset(this.parms[0]);
                stack.push(addr);
                break;
            case "breg":
                addr = new MemoryLocation(0, context.reg_fetch_int(this.parms[0], 0, GR_WIDTH));
                addr.add_offset(this.parms[0]);
                stack.push(addr);
                break;
            case "aspace_breg":
                aspace = stack.pop();
                if (aspace.elemkind != "value")
                    throw `${this.opcode}: stack operand must be an integer value`;
                addr = new MemoryLocation(aspace, context.reg_fetch_int(this.parms[0], 0, GR_WIDTH));
                addr.add_offset(this.parms[0]);
                stack.push(addr);
                break;
        }
    }
}

class ImplicitOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(IMPLICITOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a;
        switch (this.opcode) {
            case "implicit_value":
                stack.push(new ImplicitLocation(this.parms[0], 32));
                break;
            case "stack_value":
                a = stack.pop();
                if (!a.is_value())
                    throw `${this.opcode}: top of stack must be a value`;
                stack.push(new ImplicitLocation(a.value, 32));
                break;
            case "implicit_pointer":
                if (this.parms[1] != 0)
                    throw `${this.opcode}: non-zero OFFSET parameter not supported`;
                stack.push(new ImplicitPtrRefLocation(this.parms[0]));
                break;
            case "form_implicit_pointer":
                a = stack.pop();
                stack.push(new ImplicitPtrLocation(a));
                break;
        }
    }
}

class CompositeOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(COMPOSITEOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let nbits;
        switch (this.opcode) {
            case "composite":
                stack.push(new_composite_location());
                break;
            case "piece":
            case "bit_piece":
                nbits = this.parms[0];
                if (this.opcode == "piece")
                    nbits *= BITS_PER_BYTE;
                stack.push(this.eval_piece(stack, nbits));
                break;
            case "overlay":
                stack.push(this.eval_overlay(stack, BITS_PER_BYTE));
                break;
            case "bit_overlay":
                stack.push(this.eval_overlay(stack, 1));
                break;
        }
    }

    eval_piece(stack, nbits) {
        if (stack.is_empty()) {
            // DWARF 5 compatibility rule #2.
            return new_composite_location().append(nbits, new UndefinedLocation());
        }
        let a = stack.pop();
        if (!a.is_location())
            throw `${this.opcode}: top of stack must be a location`;
        if (stack.is_empty()) {
            if (a.is_composite()) {
                // DWARF 5 compatibility rule #3.
                return a.clone().append(nbits, new UndefinedLocation());
            } else {
                // DWARF 5 compatibility rule #1.
                return new_composite_location().append(nbits, a);
            }
        }
        let b = stack.pop();
        if (!b.is_location() || !b.is_composite())
            throw `${this.opcode}: second item on stack must be a composite location`;
        return b.clone().append(nbits, a);
    }

    eval_overlay(stack, bit_scale) {
        let owidth = stack.pop();
        let ostart = stack.pop();
        let loc = stack.pop();
        let base = stack.pop();
        let newloc;
        if (!owidth.is_value() || owidth.type != "int")
            throw `${this.opcode}: WIDTH operand must be an integer`;
        if (!ostart.is_value() || ostart.type != "int")
            throw `${this.opcode}: OFFSET operand must be an integer`;
        if (!loc.is_location())
            throw `${this.opcode}: LOC operand must be a location`;
        if (!base.is_location())
            throw `${this.opcode}: BASE operand must be a location`;
        if (base.is_composite()) {
            newloc = base.clone();
        } else {
            newloc = new_composite_location(base);
        }
        return newloc.overlay(ostart.value * bit_scale, owidth.value * bit_scale, loc);
    }
}

class DerefOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(DEREFOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let loc, val, aspace, addr;
        switch (this.opcode) {
            case "deref":
                loc = stack.pop();
                if (loc.elemkind != "location")
                    throw `${this.opcode}: top of stack must be a location`;
                stack.push(loc.fetch_loc());
                break;
            case "deref_size":
                loc = stack.pop();
                if (loc.elemkind != "location")
                    throw `${this.opcode}: top of stack must be a location`;
                val = loc.fetch_int(this.parms[0] * BITS_PER_BYTE);
                stack.push(new StackValue(val, "int"));
                break;
            case "deref_bits":
                loc = stack.pop();
                if (loc.elemkind != "location")
                    throw `${this.opcode}: top of stack must be a location`;
                val = loc.fetch_int(this.parms[0]);
                stack.push(new StackValue(val, "int"));
                break;
            case "deref_type":
                loc = stack.pop();
                if (loc.elemkind != "location")
                    throw `${this.opcode}: top of stack must be a location`;
                if (this.parms[1] == "int")
                    val = loc.fetch_int(this.parms[0] * BITS_PER_BYTE);
                else if (this.parms[1] == "float")
                    val = loc.fetch_float(this.parms[0] * BITS_PER_BYTE);
                else
                    throw `${this.opcode}: unsupported type ${this.parms[1]}`;
                stack.push(new StackValue(val, this.parms[1]));
                break;
            case "aspace_deref":
                addr = stack.pop();
                aspace = stack.pop();
                if (addr.elemkind != "value" || aspace.elemkind != "value")
                    throw `${this.opcode}: stack operands must be integer values`;
                loc = new MemoryLocation(aspace.value, addr.value);
                stack.push(loc.fetch_loc());
                break;
            case "aspace_deref_size":
                addr = stack.pop();
                aspace = stack.pop();
                if (addr.elemkind != "value" || aspace.elemkind != "value")
                    throw `${this.opcode}: stack operands must be integer values`;
                loc = new MemoryLocation(aspace.value, addr.value);
                val = loc.fetch_int(this.parms[0]);
                stack.push(new StackValue(val, "int"));
                break;
            case "aspace_deref_type":
                addr = stack.pop();
                aspace = stack.pop();
                if (addr.elemkind != "value" || aspace.elemkind != "value")
                    throw `${this.opcode}: stack operands must be integer values`;
                loc = new MemoryLocation(aspace.value, addr.value);
                val = loc.fetch_int(this.parms[0]);
                stack.push(new StackValue(val, this.parms[1]));
                break;
        }
    }
}

class RegvalOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(REGVALOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let bitoff, reg, rname, val;
        switch (this.opcode) {
            case "regval_type":
                throw `${this.opcode}: unimplemented`
            case "regval_bits":
                bitoff = stack.pop();
                reg = stack.pop();
                if (bitoff.elemkind != "value" || reg.elemkind != "value")
                    throw `${this.opcode}: stack operands must be integer values`;
                if (reg.value < 32)
                    rname = "r" + reg.value;
                else if (reg.value < 64)
                    rname = "f" + (reg.value - 32);
                else
                    rname = "v" + (reg.value - 64);
                val = context.reg_fetch_int(rname, bitoff.value, this.parms[0]);
                stack.push(new StackValue(val, "int"));
                break;
        }
    }
}

class ContextOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(CONTEXTOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let loc;
        switch (this.opcode) {
            case "push_object_location":
                loc = context.current_object_location;
                if (loc === null)
                    loc = new UndefinedLocation();
                stack.push(loc);
                break;
            case "form_tls_location":
                loc = new MemoryLocation(0, 0);
                loc.add_offset(context.thread_pointer);
                stack.push(loc);
                break;
            case "push_lane":
                stack.push(new StackValue(context.current_lane, "int"));
                break;
            case "call_frame_cfa":
                throw `${this.opcode}: unimplemented`;
        }
    }
}

class FlowOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(FLOWOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let a;
        switch (this.opcode) {
            case "skip":
                console.log(`skip ${this.parms[0]}`);
                return this.parms[0];
            case "bra":
                a = stack.pop();
                if (!a.is_value())
                    throw `${this.opcode}: top of stack must be a value`
                if (a.value == 0)
                    return null;
                return this.parms[0];
            case "call":
                throw `${this.opcode}: unimplemented`
        }
    }
}

class SimOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(SIMOP, label, opcode, parms, comment, canonical_op);
    }

    eval(stack) {
        let loc, val;
        switch (this.opcode) {
            case "store":
                val = stack.pop();
                loc = stack.pop();
                if (val.elemkind != "value")
                    throw `${this.opcode}: top of stack must be a value`;
                if (loc.elemkind != "location")
                    throw `${this.opcode}: second item on stack must be a location`;
                if (this.parms[1] == "int")
                    loc.store_int(this.parms[0] * BITS_PER_BYTE, val.value);
                else if (this.parms[1] == "float")
                    loc.store_float(this.parms[0] * BITS_PER_BYTE, val.value);
                break;
            case "end":
                loc = stack.elem(0);
                if (context.expr_class == "loc") {
                    if (!loc.is_location()) {
                        if (loc.type != "int")
                            throw "expression was expected to yield a location";
                        // DWARF 5 compatibility
                        stack.pop();
                        stack.push(new MemoryLocation(0, loc.value));
                    }
                    if (context.composite_model == "m") {
                        if (!loc.is_composite()) {
                            stack.pop();
                            stack.push(new_composite_location(loc));
                        }
                    }
                } else {
                    if (!loc.is_value())
                        throw "expression was expected to yield a value";
                }
                break;
        }
    }
}

class LiveOperation extends Operation {
    constructor(label, opcode, parms, comment, canonical_op) {
        super(LIVEOP, label, opcode, parms, comment, canonical_op);
    }
}

// Class TraceStep wraps the Stack class and captures a step in the trace
// of the expression evaluation, allowing backward steps.

class TraceStep {
    constructor(stack, lastpc) {
        this.stack = stack;
        this.pops = [];
        this.pushes = 0;
        this.lastpc = lastpc;
    }

    is_empty() {
        return this.stack.is_empty();
    }

    elem(n) {
        return this.stack.elem(n);
    }

    pop() {
        let a = this.stack.pop();
        this.pops.unshift(a);
        return a;
    }

    push(a) {
        this.stack.push(a);
        this.pushes += 1;
    }

    undo() {
        for (let i = 0; i < this.pushes; i++)
            this.stack.pop();
        this.pops.forEach((a) => {
            this.stack.push(a);
        });
        return this.lastpc;
    }
}

// Class Expr represents an expression.
// It holds a sequence of DWARF operations.

class Expr {
    constructor(view, stack) {
        this.view = view;
        this.stack = stack;
        this.expression = [];
        this.pc = 0;
        this.trace = [];
        this.implicit_push = false;
        if (view)
            view.setpc(0);
    }

    // Is the pc at the end of the expression?
    at_end() {
        return (this.pc >= this.expression.length);
    }

    // Append an operation to the expression.
    append(op) {
        this.expression.push(op);
        if (this.view)
            this.view.append(op);
    }

    // Add implicit DW_OP_push_object_address.
    add_implicit_push() {
        if (this.implicit_push)
            return false;
        if (this.trace.length > 0) {
            this.rewind();
            controller.show_note("Rewound evaluation before adding implicit DW_OP_push_object_address.");
        }
        this.implicit_push = true;
        let op = new ContextOperation(null, "push_object_location", [], "(implicit)", "implicit_push");
        this.expression.unshift(op);
        if (this.view)
            this.view.add_first_op(op);
        return true;
    }

    // Remove implicit DW_OP_push_object_address.
    remove_implicit_push() {
        if (!this.implicit_push)
            return false;
        if (this.trace.length > 0) {
            this.rewind();
            controller.show_note("Rewound evaluation before removing implicit DW_OP_push_object_address.");
        }
        this.implicit_push = false;
        this.expression.shift();
        if (this.view)
            this.view.remove_first_op();
        return true;
    }

    // Step backward.
    step_backward() {
        if (this.trace.length < 1)
            return false;
        let trace_step = this.trace.pop();
        this.pc = trace_step.undo();
        if (this.view)
            this.view.setpc(this.pc);
    }

    // Execute one operation.
    step_forward() {
        if (this.at_end())
            return false;
        let trace_step = new TraceStep(this.stack, this.pc);
        let op = this.expression[this.pc];
        let lab = null;
        try {
            lab = op.eval(trace_step);
        }
        catch (err) {
            trace_step.undo();
            // controller.edit_prev_op();
            throw err;
        }
        if (!lab) {
            this.pc += 1;
        } else {
            let newpc = this.find_label(lab);
            if (newpc) {
                if (newpc <= this.pc) {
                    controller.pause();
                    controller.show_note("Evaluation paused after backward branch");
                }
                this.pc = newpc;
            } else {
                trace_step.undo();
                throw `${op.opcode}: unresolved branch to ${lab}`;
            }
        }
        this.trace.push(trace_step);
        if (this.view)
            this.view.setpc(this.pc);
        return true;
    }

    // Find an operation with the given label.
    find_label(lab) {
        for (let i = 0; i < this.expression.length; i++) {
            if (this.expression[i].label === lab)
                return i;
        }
        return null;
    }

    // Edit the previous operation.
    edit_prev_op() {
        if (this.expression.length == 0)
            return null;

        // We can't edit the implicit push.
        if (this.implicit_push && this.expression.length == 1) {
            controller.show_note("Can't edit implicit operation.");
            return null;
        }
        // We can't back up into a branch that has already been taken.
        let prevop = this.expression.length - 1;
        for (let i = 0; i < this.trace.length - 1; i++) {
            if (this.trace[i].lastpc == prevop) {
                controller.show_note("Can't edit past a taken branch. Rewind to edit.");
                return null;
            }
        }
        if (this.pc >= this.expression.length)
            this.step_backward();
        this.view.remove_last_op();
        return this.expression.pop();
    }

    // Return a string summary of this expression.
    display() {
        let ops = [];
        this.expression.forEach((op) => {
            if (op.canonical_op != "implicit_push")
                ops.push(op.canonical_op);
        });
        let txt = ops.join("; ");
        if (txt.length > 30) {
            let m = txt.match(".*;");
            if (m)
                txt = m[0] + "…";
        }
        return txt;
    }

    // Return a URL hash component to reconstruct this expression.
    hash() {
        let ops = [];
        this.expression.forEach((op) => {
            if (op.canonical_op != "implicit_push")
                ops.push(op.canonical_op);
        });
        return ops.join(";");
    }

    // Rewind evaluation to the start.
    rewind() {
        this.pc = 0;
        this.trace = [];
        if (this.view)
            this.view.setpc(0);
        this.stack.clear();
    }

    // Clear the expression.
    clear() {
        this.expression = [];
        this.pc = 0;
        this.trace = [];
        this.implicit_push = false;
        if (this.view)
            this.view.clear();
    }
}

// Class ExprView manages the view of an expression,
// rendered in a container div in the DOM.

class ExprView {
    constructor(ediv) {
        this.ediv = ediv;
        this.placeholder = ediv.getElementsByClassName("placeholder").item(0);
        this.pcdiv = null;
        this.setpc(0);
    }

    // Append an operation to the expression.
    append(op) {
        let opdiv = this.render_op(op);
        let ediv = this.ediv;
        ediv.insertBefore(opdiv, this.placeholder);
        ediv.scrollTop = Math.max(0, ediv.scrollHeight - ediv.clientHeight);
        if (this.pcdiv === this.placeholder)
            this.setpc(this.pc);
    }

    // Render the operation in a div.
    render_op(op) {
        let opdiv = document.createElement("div");
        let span = document.createElement("span");
        span.classList.add("op");
        let t = document.createTextNode(op.display());
        span.appendChild(t);
        opdiv.appendChild(span);
        if (op.comment) {
            span = document.createElement("span");
            span.classList.add("comment");
            t = document.createTextNode(op.comment);
            span.appendChild(t);
            opdiv.appendChild(span);
        }
        return opdiv;
    }

    // Set the pc indicator.
    setpc(pc) {
        if (this.pcdiv)
            this.pcdiv.classList.remove("atpc");
        let opdiv = this.ediv.children.item(pc);
        opdiv.classList.add("atpc");
        this.pc = pc;
        this.pcdiv = opdiv;
    }

    // Insert an operation at the beginning of the expression.
    // PC must be 0.
    add_first_op(op) {
        if (this.pcdiv !== this.ediv.firstElementChild)
            return;
        let opdiv = this.render_op(op);
        let ediv = this.ediv;
        ediv.insertBefore(opdiv, this.ediv.firstElementChild);
        ediv.scrollTop = 0;
        this.setpc(0);
    }

    // Remove the first (implicit push) operation.
    remove_first_op() {
        let first_op = this.ediv.firstElementChild;
        if (first_op === this.placeholder)
            return;
        if (this.pcdiv !== first_op)
            return;
        this.ediv.removeChild(first_op);
        this.pcdiv = null;
        this.setpc(0);
    }

    // Remove the last operation.
    remove_last_op() {
        let prev = this.placeholder.previousElementSibling;
        if (prev) {
            this.ediv.removeChild(prev);
            if (this.pcdiv === prev)
                this.setpc(this.pc);
        }
    }

    // Clear the expression.
    clear() {
        let ediv = this.ediv;
        while (ediv.firstChild !== this.placeholder) {
            ediv.removeChild(ediv.firstChild);
        }
        this.setpc(0);
    }
}
