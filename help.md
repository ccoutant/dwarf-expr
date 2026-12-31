## How to use the DWARF expression simulator

Type DWARF expression operations in the input line and press return.
Enter inline parameters after the opcode, separated by spaces.
The expression is evaluated live, as you type it, when the “Run” button is on.

You can add a label to an operation as a target for a `skip` or `bra` operation.
Enter the label followed by a “:” before the opcode.

Multiple operations, separated by semicolons, can be entered on one line.
All text after a “#” up to the next semicolon or end of line, is treated as a comment.

Evaluation pauses at an evaluation error, or at a backward branch (to guard
against infinite loops).
Press “Run” to resume live execution, or press
the &#x25b6;&#xfe0e; button (or the down arrow key) to step forward one operation
at a time.

The &#x25c0;&#xfe0e; button (or the up arrow key) reverses execution one
step at a time.

The &#x25c0;&#xfe0e;&#x25c0;&#xfe0e; button rewinds execution
to the beginning, clearing the stack.

The selector at the top of the expression pane lets you select the
DWARF attribute whose value will be the expression under construction.
If the selected attribute uses an implicit `push_object_location` operation,
it is added automatically at the beginning of the expression.


## DWARF operations

You do not need to type the `DW_OP_` prefix.

Supported operations:

- `dup`
- `drop`
- `pick`
- `over`
- `swap`
- `rot`
- `nop`
- `lit<n>` (*or* `lit` *VAL*)
- `const*` *VAL*
- `abs`
- `neg`
- `not`
- `plus_uconst` *B*
- `plus` (*or* +)
- `minus` (*or* &minus;)
- `mul` (*or* \*)
- `div` (*or* /)
- `mod_trunc`
- `mod_floor` (*or* %)
- `and` (*or* &)
- `or` (*or* |)
- `shl`
- `shr`
- `shra`
- `xor`
- `convert` *TYPE*
- `undefined` (*or* `undef`)
- `reg`*N* (*or* `reg` *N*)
- `regx` *N*
- `addr` *ADDR*
- `mem`
- `fbreg` *OFFSET*
- `breg*` *OFFSET*
- `bregx` *REG* *OFFSET*
- `aspace_bregx` *REG* *OFFSET*
- `implicit_value` *VAL*
- `stack_value`
- `implicit_pointer` *REF* *OFFSET*
- `composite`
- `piece` *SIZE*
- `bit_piece` *SIZE* *OFFSET*
- `offset`
- `bit_offset`
- `deref`
- `deref_size` *SIZE*
- `deref_type` *SIZE* *TYPE*
- `aspace_deref`
- `aspace_deref_size` *SIZE*
- `aspace_deref_type` *SIZE* *TYPE*
- `regval_bits` *NBITS*
- `push_object_location`
- `form_tls_location`
- `push_lane`
- `le` (*or* <=)
- `ge` (*or* >=)
- `eq` (*or* =)
- `lt` (*or* <)
- `gt` (*or* >)
- `ne` (*or* !=)
- `skip` *LABEL*
- `bra` *LABEL*

Unimplemented and unsupported operations:

- `constx` *INDEX*
- `addrx` *INDEX*
- `reinterpret` *TYPE*
- `regval_type` *REG* *TYPE*
- `call_frame_cfa`
- `call*` *REF*
- `entry_value` *EXPR*

Literals and constants can be entered alone without the “lit” opcode.
All literal and constant operations simply push a value on the stack
without regard to sign.

For `const_type`, `convert`, `deref_type`, and `aspace_deref_type`,
the type may be “int” or “float”.

For `implicit_pointer`, the *OFFSET* parameter must be 0.

For `bit_piece`, the *OFFSET* parameter must be 0.

For `regval_bits`, register numbers 0–31 map to “r0”–“r31”,
register numbers 32–63 map to “f0”–“f31”,
and register numbers 64–95 map to “v0”–“v31”.


## Evaluation context

The context includes two memory address spaces: 0 (the default) and 1.
Addresses within each address space can range from 0 to 0x7ffffff.

Registers can have arbitrary names.
If a register name begins with “f”, it is a floating-point register (64 bits);
if the name begins with “v”, it is a vector register (8 &times; 32 bits);
otherwise, it is a general register (32 bits).

The thread pointer has the (arbitrary) address 0x7000 in address space 0.
TLS locations are formed by adding the TLS offset to the thread pointer.

The current frame base has the (arbitrary) address 0x8000 in address space 0.

This simulator currently supports only big-endian byte order.


## Experimental extensions

The following experimental operations are supported:

- `form_implicit_pointer`
- `overlay`
- `bit_overlay`
- `fetch_ptr`
- `deref_bits` *SIZE*

The `form_implicit_pointer` operation pops a location *LOC* from the stack
and pushes a new implicit pointer location that refers to *LOC*.

The overlay operations implement the proposal in Issue [251120.1][251120.1].

The `deref` operation pushes a location,
and `fetch_ptr` is accepted as an alias.
When the location being dereferenced is a memory, register,
or implicit value location, the fetched bytes are treated
as a pointer to the default address space in memory.
When the location is an implicit pointer location,
the location referenced by the implicit pointer is pushed.

The `deref_bits` operation works like `deref_size`,
with the *SIZE* operand in bits.

The `plus` operation accepts *LOC + OFFSET*, and is equivalent to `offset`.
The `minus` operation accepts *LOC &minus; OFFSET*.

For expressions for the `DW_AT_allocated` attribute,
which typically test a dereferenced pointer against `NULL`,
the `eq` and `ne` operations accept *LOC op 0*.
A location tests as equal to 0 when it refers
to the default address space with an offset of 0,
or when it refers to an undefined location.
Implicit pointer locations test as not equal to 0.

This simulator implements either of two composite models.
The “Pieces model” button at the top of the stack pane
selects the pieces model, as used for DWARF 5 composites and
extended by the overlay proposal in Issue [251120.1][251120.1].
The “Mappings model” button selects the mappings model
as described in Issue [260422.1][260422.1].


## Simulator operations

The following operations are provided to modify the context
and simulate typical consumer (debugger) operations:

- `store` *SIZE*
- `end`
- `struct_type` *NAME*
- `array_type` *NAME*
- `member` *STRUCT* *MEMBER-NAME* *MEMBER-TYPE*
- `variable` *NAME* *TYPE*

The `store` operation pops two items from the stack: a VALUE
and a LOCATION. It then stores the value at the location,
emulating the action of a debugger writing to the process
context. This operation can be used to store to memory
or a register.

The `end` operation checks the top-of-stack item against
the required result kind (“location” or “value”), converting
if necessary and if possible.
In the “mappings” composite model, the `end` operation
also will establish a default mapping if the result is
a simple location.

The `struct_type` and `array_type` operations create
a new type with the given tag and name.
The `member` operation adds a data member to a struct type.
The member type may be “int”, “float”, or the name of a
struct or array type.

The `variable` operation creates a new variable.
The type may be “int”, “float”, or the name of a
struct or array type.

The “Save Expression” button at the bottom lets you
save the current expression as an attribute of a type,
variable, data member, or DWARF procedure.


[251120.1]: https://dwarfstd.org/issues/251120.1.html
[260422.1]: https://dwarfstd.org/issues/260422.1.html
