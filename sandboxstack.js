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

class StackElement {
    constructor(elemkind) {
        this.elemkind = elemkind;
    }

    is_value() {
        return false;
    }

    is_location() {
        return false;
    }

    display() {
        return { kind: this.elemkind };
    }

    clone() {
        throw `clone() unimplemented for ${this.elemkind}`;
    }
}

class StackValue extends StackElement {
    constructor(v, t) {
        super("value");
        this.value = v;
        this.type = t;
    }

    is_value() {
        return true;
    }

    display() {
        return { kind: `VALUE (${this.type})`, value: this.value.toString() };
    }

    clone() {
        return new StackValue(this.value, this.type);
    }
}

class SimpleLocation extends StackElement {
    constructor(byte_offset, bit_offset) {
        super("location");
        this.byte_offset = byte_offset;
        this.bit_offset = bit_offset;
    }

    is_location() {
        return true;
    }

    is_null() {
        return false;
    }

    is_composite() {
        return false;
    }

    clear_offset() {
        this.byte_offset = 0;
        this.bit_offset = 0;
        return this;
    }

    add_offset(bytes) {
        this.byte_offset += bytes;
        return this;
    }

    add_bit_offset(bits) {
        let new_bit_offset = this.bit_offset + bits;
        this.byte_offset += Math.floor(new_bit_offset / BITS_PER_BYTE);
        this.bit_offset = new_bit_offset % BITS_PER_BYTE;
        return this;
    }

    default_mapping_mode() {
        return "1:1";
    }

    fetch_loc() {
        throw `dereference not implemented for this kind of location`;
    }

    fetch_int(nbits) {
        throw `dereference not implemented for this kind of location`;
    }

    fetch_float(nbits) {
        throw `dereference not implemented for this kind of location`;
    }

    store_int(nbits, val) {
        throw `store not implemented for this kind of location`;
    }

    store_float(nbits, val) {
        throw `store not implemented for this kind of location`;
    }

    display_offset() {
        let r = (this.byte_offset >= 10) ? "0x" : "";
        r += this.byte_offset.toString(16);
        if (this.bit_offset > 0)
            r += "." + this.bit_offset.toString(10);
        return r;
    }
}

class MemoryLocation extends SimpleLocation {
    constructor(aspace, addr) {
        super(addr, 0);
        this.aspace = aspace;
        this.width = MAX_ADDR * BITS_PER_BYTE;
    }

    is_null() {
        return (this.aspace == 0 && this.byte_offset == 0 && this.bit_offset == 0);
    }

    fetch_loc() {
        let addr = context.mem_fetch_int(this.aspace, this.byte_offset, this.bit_offset, GR_WIDTH);
        return new MemoryLocation(0, addr);
    }

    fetch_int(nbits) {
        let val = context.mem_fetch_int(this.aspace, this.byte_offset, this.bit_offset, nbits);
        return val;
    }

    fetch_float(nbits) {
        let val = context.mem_fetch_float(this.aspace, this.byte_offset, this.bit_offset, nbits);
        return val;
    }

    store_int(nbits, val) {
        context.mem_store_int(this.aspace, this.byte_offset, this.bit_offset, nbits, val);
    }

    store_float(nbits, val) {
        context.mem_store_float(this.aspace, this.byte_offset, this.bit_offset, nbits, val);
    }

    display() {
        let storage = this.aspace ? `(AS ${this.aspace})` : "";
        // let addr = `0x${this.byte_offset.toString(16)}.${this.bit_offset}`;
        return { kind: "LOC (MEM)", storage: storage, addr: this.display_offset() };
    }

    clone() {
        let r = new MemoryLocation(this.aspace, this.byte_offset);
        r.bit_offset = this.bit_offset;
        return r;
    }
}

class RegisterLocation extends SimpleLocation {
    constructor(reg) {
        super(0, 0);
        this.reg = reg;
        this.width = context.register_width(reg);
    }

    default_mapping_mode() {
        if (this.width == FR_WIDTH)
            return "fp";
        return "lsb";
    }

    fetch_loc() {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        let addr = context.reg_fetch_int(this.reg, bit_offset, GR_WIDTH);
        return new MemoryLocation(0, addr);
    }

    fetch_int(nbits) {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        let val = context.reg_fetch_int(this.reg, bit_offset, nbits);
        return val;
    }

    fetch_float(nbits) {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        let val = context.reg_fetch_float(this.reg, bit_offset, nbits);
        return val;
    }

    store_int(nbits, val) {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        context.reg_store_int(this.reg, bit_offset, nbits, val);
    }

    store_float(nbits, val) {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        context.reg_store_float(this.reg, bit_offset, nbits, val);
    }

    display() {
        let bits = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        return { kind: "LOC (REG)", storage: this.reg, offset: bits.toString() };
    }

    clone() {
        let r = new RegisterLocation(this.reg, this.width);
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        return r;
    }
}

class ImplicitLocation extends SimpleLocation {
    constructor(val, width) {
        super(0, 0);
        // FIXME: Should use class Storage.
        this.value = val;
        this.width = width;
    }

    default_mapping_mode() {
        return "lsb";
    }

    fetch_loc() {
        return new MemoryLocation(0, this.value);
    }

    fetch_int(nbits) {
        let bit_offset = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        let val = context.reg_fetch(this.reg, bit_offset, nbits);
        return val;
    }

    display() {
        return { kind: "LOC (IMPLICIT)", storage: this.value, offset: this.display_offset() };
    }

    clone() {
        let r = new ImplicitLocation(this.value, this.width);
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        return r;
    }
}

class ImplicitPtrRefLocation extends SimpleLocation {
    constructor(ref) {
        super(0, 0);
        this.ref = ref;
        this.width = GR_WIDTH;
    }

    default_mapping_mode() {
        return "iptr";
    }

    display() {
        return { kind: "LOC (IMPLICIT PTR)", storage: this.ref, offset: this.display_offset() };
    }

    clone() {
        let r = new ImplicitPtrRefLocation(this.ref);
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        return r;
    }
}

class ImplicitPtrLocation extends SimpleLocation {
    constructor(refloc) {
        super(0, 0);
        this.refloc = refloc;
        this.width = GR_WIDTH;
    }

    default_mapping_mode() {
        return "iptr";
    }

    fetch_loc() {
        return this.refloc;
    }

    display() {
        return { kind: "LOC (IMPLICIT PTR)", offset: this.display_offset(), subloc: this.refloc.display() };
    }

    clone() {
        let r = new ImplicitPtrLocation(this.refloc);
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        return r;
    }
}

class UndefinedLocation extends SimpleLocation {
    constructor() {
        super(0, 0);
        this.width = 0;
    }

    is_null() {
        return true;
    }

    display() {
        return { kind: "LOC (UNDEF)" };
    }

    clone() {
        return new UndefinedLocation();
    }
}

function new_composite_location(base) {
    if (context.composite_model == "p")
        return new CompositeLocation(base);
    else
        return new MappedLocation(base);
}

class CompositeLocation extends SimpleLocation {
    constructor(base) {
        super(0, 0);
        this.width = 0;
        this.pieces = [];
        if (base) {
            this.byte_offset = base.byte_offset;
            this.bit_offset = base.bit_offset;
            this.width = base.width - (base.byte_offset * BITS_PER_BYTE + base.bit_offset);
            let newbase = base.clone().clear_offset();
            this.pieces.push({ start: 0, width: base.width, loc: newbase });
        }
    }

    is_composite() {
        return true;
    }

    append(nbits, loc) {
        if (nbits > 0) {
            this.pieces.push({ start: this.width, width: nbits, loc: loc });
            this.width += nbits;
        }
        return this;
    }

    overlay(ostart, owidth, loc) {
        let newpieces = [];
        let newwidth = 0;
        let origin = this.byte_offset * BITS_PER_BYTE + this.bit_offset;
        let piece = this.pieces.shift();

        // Copy old pieces that are entirely before the overlay region.
        while (piece && piece.start + piece.width <= ostart + origin) {
            // console.log(`before: ${piece.start} ${piece.width}`);
            newpieces.push(piece);
            newwidth += piece.width;
            piece = this.pieces.shift();
        }

        // Split piece that is partially overlayed at the beginning of the overlay.
        if (piece && piece.start < ostart + origin) {
            // console.log(`split1: ${piece.start} ${piece.width}`);
            newpieces.push({ start: piece.start, width: ostart + origin - piece.start, loc: piece.loc });
            newwidth = ostart + origin;
            let nbits = newwidth - piece.start;
            let pwidth = piece.width - nbits;
            let newloc = piece.loc.clone().add_bit_offset(nbits);
            piece = { start: newwidth, width: pwidth, loc: newloc };
            // console.log(`remnant: ${newwidth} ${pwidth} adjust ${nbits}`);
        }

        // Insert undefined gap if necessary.
        if (newwidth < ostart + origin) {
            newpieces.push({ start: newwidth, width: ostart + origin - newwidth, loc: new UndefinedLocation() });
            newwidth = ostart + origin;
        }

        // Insert new piece.
        if (owidth > 0) {
            newpieces.push({ start: ostart + origin, width: owidth, loc: loc });
            newwidth += owidth;
            // console.log(`overlay: ${origin}+${ostart} ${owidth}`);
        }

        // Skip over old pieces that are wholly overlayed.
        while (piece && piece.start + piece.width <= newwidth) {
            // console.log(`skip: ${piece.start} ${piece.width}`);
            piece = this.pieces.shift();
        }

        // Split piece that is partially overlayed at the end of the overlay.
        if (piece && piece.start < newwidth) {
            // console.log(`split2: ${piece.start} ${piece.width}`);
            let nbits = newwidth - piece.start;
            // console.log(`adjust: ${nbits}`);
            let newloc = piece.loc.clone().add_bit_offset(nbits);
            newpieces.push({ start: piece.start + nbits, width: piece.width - nbits, loc: newloc });
            newwidth += piece.width - nbits;
            piece = this.pieces.shift();
        }

        // Copy remaining pieces.
        while (piece) {
            // console.log(`after: ${piece.start} ${piece.width}`);
            newpieces.push(piece);
            newwidth += piece.width;
            piece = this.pieces.shift();
        }

        this.pieces = newpieces;
        this.width = newwidth;
        return this;
    }

    display() {
        let dpieces = [];
        for (let i = 0; i < this.pieces.length; i++) {
            let p = this.pieces[i];
            dpieces.push({ start: p.start, width: p.width, loc: p.loc });
        }
        return { kind: "LOC (COMPOSITE)", offset: this.display_offset(), mappings: dpieces };
    }

    clone() {
        let r = new CompositeLocation();
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        r.width = this.width;
        // Shallow copy of the mappings is OK:
        // individual mappings are immutable.
        r.pieces = [...this.pieces];
        return r;
    }
}

class MappedLocation extends SimpleLocation {
    constructor(base) {
        super(0, 0);
        this.width = 0;
        this.mappings = [];
        if (base) {
            let mode = base.default_mapping_mode();
            let base_width = base.width - (base.byte_offset * BITS_PER_BYTE + base.bit_offset);
            let m = new Mapping(null, base_width, mode, base)
            this.mappings.push(m);
            this.width = base_width;
        }
    }

    is_composite() {
        return true;
    }

    append(nbits, loc) {
        return this.overlay(this.width, nbits, loc);
    }

    overlay(ovstart, nbits, loc) {
        let mode = loc.default_mapping_mode();
        if (nbits > 0) {
            let m = new Mapping(ovstart, nbits, mode, loc);
            this.mappings.push(m);
            if (ovstart + nbits > this.width)
                this.width = ovstart + nbits;
        }
        return this;
    }

    display() {
        let dmappings = [];
        for (let i = 0; i < this.mappings.length; i++) {
            let m = this.mappings[i];
            dmappings.push(m.display());
        }
        return { kind: "MAPPING", offset: this.display_offset(), mappings: dmappings };
    }

    clone() {
        let r = new MappedLocation();
        r.byte_offset = this.byte_offset;
        r.bit_offset = this.bit_offset;
        r.width = this.width;
        // Shallow copy of the mappings is OK:
        // individual mappings are immutable.
        r.mappings = [...this.mappings];
        return r;
    }
}

class Mapping {
    constructor(start, width, mode, loc) {
        this.start = start;
        this.width = width;
        this.mode = mode;
        this.loc = loc;
    }

    display() {
        return { start: this.start, width: this.width, mode: this.mode, loc: this.loc };
    }
}

class Stack {
    constructor(sview) {
        this.view = sview;
        this.stack = [];
    }

    is_empty() {
        return this.stack.length < 1;
    }

    elem(n) {
        if (n >= this.stack.length)
            throw `stack does not have ${n + 1} elements`;
        return this.stack[this.stack.length - (n + 1)];
    }

    push(elem) {
        this.stack.push(elem);
        if (this.view)
            this.view.push(elem);
    }

    pop() {
        if (this.stack.length < 1)
            throw `stack is empty`
        if (this.view)
            this.view.pop();
        return this.stack.pop();
    }

    clear() {
        this.stack = [];
        if (this.view)
            this.view.clear();
    }
}

class StackView {
    constructor(sdiv) {
        this.sdiv = sdiv;
    }

    push(elem) {
        let sdiv = this.sdiv;
        let elemdiv = document.createElement("div");
        this.render_loc(elemdiv, elem.display());
        sdiv.appendChild(elemdiv);
        sdiv.scrollTop = Math.min(0, sdiv.clientHeight - sdiv.scrollHeight);
        // map symbol: "\u21a6" 
    }

    pop() {
        let sdiv = this.sdiv;
        if (sdiv.lastChild) {
            sdiv.removeChild(sdiv.lastChild);
        }
    }

    render_loc(block, loc) {
        let txt = loc.kind;
        let txt2 = "";
        if ("value" in loc)
            txt2 += " " + loc.value;
        if ("addr" in loc)
            txt2 += " " + loc.addr;
        if ("offset" in loc)
            txt2 += " offset " + loc.offset;
        if (txt2 != "")
            txt += ":" + txt2;
        let t = document.createTextNode(txt);
        block.appendChild(t);
        if ("storage" in loc) {
            let uldiv = document.createElement("ul");
            let lidiv = document.createElement("li");
            let t = document.createTextNode("0x" + loc.storage.toString(16).padStart(4, "0"));
            lidiv.appendChild(t);
            uldiv.appendChild(lidiv);
            block.appendChild(uldiv);
        }
        if ("subloc" in loc) {
            let uldiv = document.createElement("ul");
            let lidiv = document.createElement("li");
            this.render_loc(lidiv, loc.subloc);
            uldiv.appendChild(lidiv);
            block.appendChild(uldiv);
        }
        if ("mappings" in loc) {
            let uldiv = document.createElement("ul");
            loc.mappings.forEach((m) => {
                let lidiv = document.createElement("li");
                let mstart, mend;
                let mtxt = "[";
                let locstart = m.loc.byte_offset * BITS_PER_BYTE + m.loc.bit_offset;
                if (m.start !== null) {
                    mtxt += display_bytes_and_bits(m.start) + ":";
                    if (m.start + m.width >= MAX_ADDR * BITS_PER_BYTE)
                        mtxt += "\u221e";   // (Infinity symbol)
                    else
                        mtxt += display_bytes_and_bits(m.start + m.width);
                } else if (locstart + m.width < MAX_ADDR * BITS_PER_BYTE) {
                    mtxt += display_bytes_and_bits(m.start) + ":";
                    mtxt += display_bytes_and_bits(m.start + m.width);
                } else {
                    mtxt += "\u221e";       // (Infinity symbol)
                }
                mtxt += "] ";
                mtxt += "\u21d2 ";          // (Double right arrow)
                let t = document.createTextNode(mtxt);
                lidiv.appendChild(t);
                if ("mode" in m) {
                    let sub = document.createElement("sub");
                    let t = document.createTextNode(m.mode);
                    sub.appendChild(t);
                    lidiv.appendChild(sub);
                }
                let subdiv = document.createElement("div");
                subdiv.classList.add("subloc");
                this.render_loc(subdiv, m.loc.display());
                lidiv.appendChild(subdiv);
                uldiv.appendChild(lidiv);
            });
            block.appendChild(uldiv);
        }
    }

    clear() {
        let sdiv = this.sdiv;
        while (sdiv.firstChild) {
            sdiv.removeChild(sdiv.firstChild);
        }
    }
}

function display_bytes_and_bits(nbits) {
    let nbytes = Math.floor(nbits / BITS_PER_BYTE);
    nbits = nbits % BITS_PER_BYTE;
    let r = (nbytes >= 10) ? "0x" : "";
    r += nbytes.toString(16);
    if (nbits > 0)
        r += "." + nbits.toString(10);
    return r;
}
