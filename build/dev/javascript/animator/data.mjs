//# sourceMappingURL=data.mjs.map
import * as $json from "../gleam_json/gleam/json.mjs";
import * as $decode from "../gleam_stdlib/gleam/dynamic/decode.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import {
  storageGet as storage_get,
  storageSet as storage_set,
  promptDrawingName as prompt_drawing_name,
} from "./data_ffi.mjs";
import * as $examples from "./examples.mjs";
import {
  Ok,
  Empty as $Empty,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
} from "./gleam.mjs";

export { prompt_drawing_name, storage_get, storage_set };

export class Library extends $CustomType {
  constructor(selected, drawings) {
    super();
    this.selected = selected;
    this.drawings = drawings;
  }
}
export const Library$Library = (selected, drawings) =>
  new Library(selected, drawings);
export const Library$isLibrary = (value) => value instanceof Library;
export const Library$Library$selected = (value) => value.selected;
export const Library$Library$0 = (value) => value.selected;
export const Library$Library$drawings = (value) => value.drawings;
export const Library$Library$1 = (value) => value.drawings;

const library_key = "drawings";

function fresh() {
  let $ = $examples.all;
  if ($ instanceof $Empty) {
    return new Library("", $List$Empty$const);
  } else {
    let name = $.head[0];
    return new Library(name, $examples.all);
  }
}

function with_examples(drawings) {
  return $list.fold(
    $examples.all,
    drawings,
    (acc, example) => {
      let name = example[0];
      let $ = $list.key_find(acc, name);
      if ($ instanceof Ok) {
        return acc;
      } else {
        return $list.append(acc, listPrepend(example, $List$Empty$const));
      }
    },
  );
}

function normalize(library) {
  let drawings = with_examples(library.drawings);
  if (drawings instanceof $Empty) {
    return fresh();
  } else {
    let name = drawings.head[0];
    let $ = $list.key_find(drawings, library.selected);
    if ($ instanceof Ok) {
      return new Library(library.selected, drawings);
    } else {
      return new Library(name, drawings);
    }
  }
}

function drawing_decoder() {
  return $decode.field(
    "name",
    $decode.string,
    (name) => {
      return $decode.field(
        "source",
        $decode.string,
        (source) => { return $decode.success([name, source]); },
      );
    },
  );
}

function library_decoder() {
  return $decode.field(
    "selected",
    $decode.string,
    (selected) => {
      return $decode.field(
        "drawings",
        $decode.list(drawing_decoder()),
        (drawings) => {
          return $decode.success(new Library(selected, drawings));
        },
      );
    },
  );
}

/**
 * The saved library, or the built-in examples when nothing is stored yet or
 * the stored string cannot be read.
 */
export function load() {
  let $ = storage_get(library_key);
  if ($ instanceof Ok) {
    let raw = $[0];
    let $1 = $json.parse(raw, library_decoder());
    if ($1 instanceof Ok) {
      let library = $1[0];
      return normalize(library);
    } else {
      return fresh();
    }
  } else {
    return fresh();
  }
}

function encode_drawing(drawing) {
  let name = drawing[0];
  let source = drawing[1];
  return $json.object(
    listPrepend(
      ["name", $json.string(name)],
      listPrepend(["source", $json.string(source)], $List$Empty$const),
    ),
  );
}

function encode_library(library) {
  return $json.object(
    listPrepend(
      ["selected", $json.string(library.selected)],
      listPrepend(
        ["drawings", $json.array(library.drawings, encode_drawing)],
        $List$Empty$const,
      ),
    ),
  );
}

/**
 * Replace the saved library with this one.
 */
export function save(library) {
  return storage_set(library_key, $json.to_string(encode_library(library)));
}
