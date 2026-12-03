//# sourceMappingURL=app.mjs.map
import * as $float from "../gleam_stdlib/gleam/float.mjs";
import * as $int from "../gleam_stdlib/gleam/int.mjs";
import * as $list from "../gleam_stdlib/gleam/list.mjs";
import * as $result from "../gleam_stdlib/gleam/result.mjs";
import * as $string from "../gleam_stdlib/gleam/string.mjs";
import * as $lustre from "../lustre/lustre.mjs";
import * as $attr from "../lustre/lustre/attribute.mjs";
import * as $effect from "../lustre/lustre/effect.mjs";
import * as $element from "../lustre/lustre/element.mjs";
import * as $html from "../lustre/lustre/element/html.mjs";
import * as $event from "../lustre/lustre/event.mjs";
import * as $builtins from "./builtins.mjs";
import * as $data from "./data.mjs";
import { Library } from "./data.mjs";
import * as $drawing from "./drawing.mjs";
import * as $editor from "./editor.mjs";
import * as $errors from "./errors.mjs";
import {
  Ok,
  Error,
  List$Empty$const as $List$Empty$const,
  prepend as listPrepend,
  CustomType as $CustomType,
  makeError,
} from "./gleam.mjs";
import * as $parser from "./parser.mjs";
import * as $render from "./render.mjs";
import * as $shape from "./shape.mjs";

const FILEPATH = "src\\app.gleam";

export class Model extends $CustomType {
  constructor(source, code_open, output, shape_slider, speed, drawings, selected, lives, score, over, playing) {
    super();
    this.source = source;
    this.code_open = code_open;
    this.output = output;
    this.shape_slider = shape_slider;
    this.speed = speed;
    this.drawings = drawings;
    this.selected = selected;
    this.lives = lives;
    this.score = score;
    this.over = over;
    this.playing = playing;
  }
}
export const Model$Model = (source, code_open, output, shape_slider, speed, drawings, selected, lives, score, over, playing) =>
  new Model(source,
  code_open,
  output,
  shape_slider,
  speed,
  drawings,
  selected,
  lives,
  score,
  over,
  playing);
export const Model$isModel = (value) => value instanceof Model;
export const Model$Model$source = (value) => value.source;
export const Model$Model$0 = (value) => value.source;
export const Model$Model$code_open = (value) => value.code_open;
export const Model$Model$1 = (value) => value.code_open;
export const Model$Model$output = (value) => value.output;
export const Model$Model$2 = (value) => value.output;
export const Model$Model$shape_slider = (value) => value.shape_slider;
export const Model$Model$3 = (value) => value.shape_slider;
export const Model$Model$speed = (value) => value.speed;
export const Model$Model$4 = (value) => value.speed;
export const Model$Model$drawings = (value) => value.drawings;
export const Model$Model$5 = (value) => value.drawings;
export const Model$Model$selected = (value) => value.selected;
export const Model$Model$6 = (value) => value.selected;
export const Model$Model$lives = (value) => value.lives;
export const Model$Model$7 = (value) => value.lives;
export const Model$Model$score = (value) => value.score;
export const Model$Model$8 = (value) => value.score;
export const Model$Model$over = (value) => value.over;
export const Model$Model$9 = (value) => value.over;
export const Model$Model$playing = (value) => value.playing;
export const Model$Model$10 = (value) => value.playing;

export class SetCode extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetCode = ($0) => new SetCode($0);
export const Msg$isSetCode = (value) => value instanceof SetCode;
export const Msg$SetCode$0 = (value) => value[0];

export class SetShape extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetShape = ($0) => new SetShape($0);
export const Msg$isSetShape = (value) => value instanceof SetShape;
export const Msg$SetShape$0 = (value) => value[0];

export class SetSpeed extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SetSpeed = ($0) => new SetSpeed($0);
export const Msg$isSetSpeed = (value) => value instanceof SetSpeed;
export const Msg$SetSpeed$0 = (value) => value[0];

export class SelectDrawing extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$SelectDrawing = ($0) => new SelectDrawing($0);
export const Msg$isSelectDrawing = (value) => value instanceof SelectDrawing;
export const Msg$SelectDrawing$0 = (value) => value[0];

export class AddDrawing extends $CustomType {
  constructor($0) {
    super();
    this[0] = $0;
  }
}
export const Msg$AddDrawing = ($0) => new AddDrawing($0);
export const Msg$isAddDrawing = (value) => value instanceof AddDrawing;
export const Msg$AddDrawing$0 = (value) => value[0];

export class ToggleCode extends $CustomType {}
export const Msg$ToggleCode$const = new ToggleCode();
export const Msg$ToggleCode = () => Msg$ToggleCode$const;
export const Msg$isToggleCode = (value) => value instanceof ToggleCode;

export class ResetClock extends $CustomType {}
export const Msg$ResetClock$const = new ResetClock();
export const Msg$ResetClock = () => Msg$ResetClock$const;
export const Msg$isResetClock = (value) => value instanceof ResetClock;

export class Game extends $CustomType {
  constructor($0, $1, $2, $3) {
    super();
    this[0] = $0;
    this[1] = $1;
    this[2] = $2;
    this[3] = $3;
  }
}
export const Msg$Game = ($0, $1, $2, $3) => new Game($0, $1, $2, $3);
export const Msg$isGame = (value) => value instanceof Game;
export const Msg$Game$0 = (value) => value[0];
export const Msg$Game$1 = (value) => value[1];
export const Msg$Game$2 = (value) => value[2];
export const Msg$Game$3 = (value) => value[3];

export class PlayAgain extends $CustomType {}
export const Msg$PlayAgain$const = new PlayAgain();
export const Msg$PlayAgain = () => Msg$PlayAgain$const;
export const Msg$isPlayAgain = (value) => value instanceof PlayAgain;

const initial_speed = "1";

const initial_shape = 0;

const default_code = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n";

const stroke_color = "#e8d8b0";

const new_drawing = "new-drawing";

/**
 * Your app's public address, once you've deployed it in Problem 13, such as
 * "https://your-username.github.io/animator/".
 */
export const public_url = "https://jhernandez-codes.github.io/Animator/";

/**
 * Set to True if you would like your app's URL included in the course gallery.
 */
export const include_app_in_gallery = false;

/**
 * A link to your video from Problem 14, which anyone with the link can watch.
 */
export const video_url = "";

/**
 * Set to True if you would like your video included in the course gallery.
 */
export const include_video_in_gallery = false;

function parse_rate(raw) {
  let $ = $float.parse(raw);
  if ($ instanceof Ok) {
    return $;
  } else {
    let $1 = $int.parse(raw);
    if ($1 instanceof Ok) {
      let n = $1[0];
      return new Ok($int.to_float(n));
    } else {
      return new Error(undefined);
    }
  }
}

function apply_speed(raw) {
  let $ = parse_rate(raw);
  if ($ instanceof Ok) {
    let rate = $[0];
    return $render.set_speed(rate);
  } else {
    return undefined;
  }
}

function source_named(drawings, name) {
  let $ = $list.key_find(drawings, name);
  if ($ instanceof Ok) {
    let source = $[0];
    return source;
  } else {
    return default_code;
  }
}

export function init(_) {
  let library = $data.load();
  let source = source_named(library.drawings, library.selected);
  return [
    new Model(
      source,
      true,
      "",
      initial_shape,
      initial_speed,
      library.drawings,
      library.selected,
      5,
      0,
      false,
      false,
    ),
    $effect.batch(
      listPrepend(
        $editor.mount(source, (var0) => { return new SetCode(var0); }),
        listPrepend(
          $effect.from((dispatch) => { return dispatch(new SetCode(source)); }),
          listPrepend(
            $effect.from((_) => { return apply_speed(initial_speed); }),
            listPrepend(
              $effect.from(
                (dispatch) => {
                  return $render.watch_game(
                    (lives, score, over, playing) => {
                      return dispatch(new Game(lives, score, over, playing));
                    },
                  );
                },
              ),
              $List$Empty$const,
            ),
          ),
        ),
      ),
    ),
  ];
}

function run_source(shape_slider, source) {
  let $ = $parser.parse_program(source, $builtins.global_frame());
  if ($ instanceof Ok) {
    let program = $[0];
    let _pipe = $drawing.try_draw(shape_slider, program);
    return $result.map_error(_pipe, $errors.error_message);
  } else {
    return $;
  }
}

function render_paths(paths) {
  return $list.map(
    paths,
    (path) => { return $render.render_path(path, stroke_color); },
  );
}

function show_drawing(frames) {
  return $effect.from((_) => { return $render.set_drawing(frames); });
}

function evaluate(model, source) {
  let $ = run_source(model.shape_slider, source);
  if ($ instanceof Ok) {
    let paths = $[0];
    return [
      new Model(
        source,
        model.code_open,
        "",
        model.shape_slider,
        model.speed,
        model.drawings,
        model.selected,
        model.lives,
        model.score,
        model.over,
        model.playing,
      ),
      show_drawing(render_paths(paths)),
    ];
  } else {
    let msg = $[0];
    return [
      new Model(
        source,
        model.code_open,
        msg,
        model.shape_slider,
        model.speed,
        model.drawings,
        model.selected,
        model.lives,
        model.score,
        model.over,
        model.playing,
      ),
      $effect.none(),
    ];
  }
}

function save_library(model) {
  return $effect.from(
    (_) => { return $data.save(new Library(model.selected, model.drawings)); },
  );
}

function clear_drawing() {
  return $effect.from((_) => { return $render.set_drawing($List$Empty$const); });
}

function open_drawing(model, name) {
  let source = source_named(model.drawings, name);
  let model$1 = new Model(
    source,
    model.code_open,
    model.output,
    model.shape_slider,
    model.speed,
    model.drawings,
    name,
    model.lives,
    model.score,
    model.over,
    model.playing,
  );
  let $ = run_source(model$1.shape_slider, source);
  if ($ instanceof Ok) {
    return [
      model$1,
      $effect.batch(
        listPrepend(
          $editor.mount(source, (var0) => { return new SetCode(var0); }),
          listPrepend(
            $effect.from(
              (dispatch) => { return dispatch(new SetCode(source)); },
            ),
            $List$Empty$const,
          ),
        ),
      ),
    ];
  } else {
    let msg = $[0];
    let model$2 = new Model(
      model$1.source,
      model$1.code_open,
      msg,
      model$1.shape_slider,
      model$1.speed,
      model$1.drawings,
      model$1.selected,
      model$1.lives,
      model$1.score,
      model$1.over,
      model$1.playing,
    );
    return [
      model$2,
      $effect.batch(
        listPrepend(
          $editor.mount(source, (var0) => { return new SetCode(var0); }),
          listPrepend(
            clear_drawing(),
            listPrepend(save_library(model$2), $List$Empty$const),
          ),
        ),
      ),
    ];
  }
}

function write_source(drawings, name, source) {
  return $list.map(
    drawings,
    (drawing) => {
      let $ = drawing[0] === name;
      if ($) {
        return [name, source];
      } else {
        return drawing;
      }
    },
  );
}

export function update(model, msg) {
  if (msg instanceof SetCode) {
    let text = msg[0];
    let drawings = write_source(model.drawings, model.selected, text);
    let $ = evaluate(
      new Model(
        model.source,
        model.code_open,
        model.output,
        model.shape_slider,
        model.speed,
        drawings,
        model.selected,
        model.lives,
        model.score,
        model.over,
        model.playing,
      ),
      text,
    );
    let next = $[0];
    let draw = $[1];
    return [
      next,
      $effect.batch(
        listPrepend(draw, listPrepend(save_library(next), $List$Empty$const)),
      ),
    ];
  } else if (msg instanceof SetShape) {
    let raw = msg[0];
    let $ = $int.parse(raw);
    if ($ instanceof Ok) {
      let n = $[0];
      return evaluate(
        new Model(
          model.source,
          model.code_open,
          model.output,
          n,
          model.speed,
          model.drawings,
          model.selected,
          model.lives,
          model.score,
          model.over,
          model.playing,
        ),
        model.source,
      );
    } else {
      return [model, $effect.none()];
    }
  } else if (msg instanceof SetSpeed) {
    let raw = msg[0];
    return [
      new Model(
        model.source,
        model.code_open,
        model.output,
        model.shape_slider,
        raw,
        model.drawings,
        model.selected,
        model.lives,
        model.score,
        model.over,
        model.playing,
      ),
      $effect.from((_) => { return apply_speed(raw); }),
    ];
  } else if (msg instanceof SelectDrawing) {
    let name = msg[0];
    let $ = name === new_drawing;
    if ($) {
      return [
        model,
        $effect.from(
          (dispatch) => {
            return dispatch(new AddDrawing($data.prompt_drawing_name()));
          },
        ),
      ];
    } else {
      return open_drawing(model, name);
    }
  } else if (msg instanceof AddDrawing) {
    let name = msg[0];
    let $ = $string.trim(name);
    if ($ === "") {
      return [model, $effect.none()];
    } else {
      let name$1 = $;
      let $1 = $list.key_find(model.drawings, name$1);
      if ($1 instanceof Ok) {
        return open_drawing(model, name$1);
      } else {
        let drawings = $list.append(
          model.drawings,
          listPrepend([name$1, default_code], $List$Empty$const),
        );
        return open_drawing(
          new Model(
            model.source,
            model.code_open,
            model.output,
            model.shape_slider,
            model.speed,
            drawings,
            model.selected,
            model.lives,
            model.score,
            model.over,
            model.playing,
          ),
          name$1,
        );
      }
    }
  } else if (msg instanceof ToggleCode) {
    return [
      new Model(
        model.source,
        !model.code_open,
        model.output,
        model.shape_slider,
        model.speed,
        model.drawings,
        model.selected,
        model.lives,
        model.score,
        model.over,
        model.playing,
      ),
      $effect.none(),
    ];
  } else if (msg instanceof ResetClock) {
    return [model, $effect.from((_) => { return $render.reset_clock(); })];
  } else if (msg instanceof Game) {
    let lives = msg[0];
    let score = msg[1];
    let over = msg[2];
    let playing = msg[3];
    return [
      new Model(
        model.source,
        model.code_open,
        model.output,
        model.shape_slider,
        model.speed,
        model.drawings,
        model.selected,
        lives,
        score,
        over,
        playing,
      ),
      $effect.none(),
    ];
  } else {
    return [model, $effect.from((_) => { return $render.restart_game(); })];
  }
}

function view_output(model) {
  let $ = model.output;
  if ($ === "") {
    return $element.none();
  } else {
    let text = $;
    return $html.p(
      listPrepend(
        $attr.class$("error-banner"),
        listPrepend($attr.attribute("role", "status"), $List$Empty$const),
      ),
      listPrepend($html.text(text), $List$Empty$const),
    );
  }
}

function view_reset() {
  return $html.button(
    listPrepend(
      $attr.class$("icon-btn reset-clock"),
      listPrepend(
        $attr.attribute("title", "Reset"),
        listPrepend($event.on_click(Msg$ResetClock$const), $List$Empty$const),
      ),
    ),
    listPrepend($html.text("↺"), $List$Empty$const),
  );
}

function view_speed_slider(model) {
  return $html.label(
    listPrepend($attr.class$("control"), $List$Empty$const),
    listPrepend(
      $html.span(
        listPrepend($attr.class$("control-label"), $List$Empty$const),
        listPrepend($html.text("speed"), $List$Empty$const),
      ),
      listPrepend(
        $html.input(
          listPrepend(
            $attr.type_("range"),
            listPrepend(
              $attr.min("-2"),
              listPrepend(
                $attr.max("2"),
                listPrepend(
                  $attr.step("0.1"),
                  listPrepend(
                    $attr.value(model.speed),
                    listPrepend(
                      $attr.attribute("data-test-id", "speed-slider"),
                      listPrepend(
                        $event.on_input(
                          (var0) => { return new SetSpeed(var0); },
                        ),
                        $List$Empty$const,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        listPrepend(
          $html.span(
            listPrepend($attr.class$("control-value"), $List$Empty$const),
            listPrepend($html.text(model.speed), $List$Empty$const),
          ),
          $List$Empty$const,
        ),
      ),
    ),
  );
}

function view_shape_slider(model) {
  return $html.label(
    listPrepend($attr.class$("control"), $List$Empty$const),
    listPrepend(
      $html.span(
        listPrepend($attr.class$("control-label"), $List$Empty$const),
        listPrepend($html.text("shape"), $List$Empty$const),
      ),
      listPrepend(
        $html.input(
          listPrepend(
            $attr.type_("range"),
            listPrepend(
              $attr.min("0"),
              listPrepend(
                $attr.max("100"),
                listPrepend(
                  $attr.step("1"),
                  listPrepend(
                    $attr.value($int.to_string(model.shape_slider)),
                    listPrepend(
                      $attr.attribute("data-test-id", "shape-slider"),
                      listPrepend(
                        $event.on_input(
                          (var0) => { return new SetShape(var0); },
                        ),
                        $List$Empty$const,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ),
        listPrepend(
          $html.span(
            listPrepend($attr.class$("control-value"), $List$Empty$const),
            listPrepend(
              $html.text($int.to_string(model.shape_slider)),
              $List$Empty$const,
            ),
          ),
          $List$Empty$const,
        ),
      ),
    ),
  );
}

function view_drawing_menu(model) {
  return $html.div(
    listPrepend($attr.class$("control"), $List$Empty$const),
    listPrepend(
      $html.label(
        listPrepend(
          $attr.for$("drawing-select"),
          listPrepend($attr.class$("control-label"), $List$Empty$const),
        ),
        listPrepend($html.text("drawing"), $List$Empty$const),
      ),
      listPrepend(
        $html.select(
          listPrepend(
            $attr.id("drawing-select"),
            listPrepend(
              $attr.value(model.selected),
              listPrepend(
                $attr.attribute("data-test-id", "drawing-select"),
                listPrepend(
                  $event.on_change(
                    (var0) => { return new SelectDrawing(var0); },
                  ),
                  $List$Empty$const,
                ),
              ),
            ),
          ),
          $list.append(
            $list.map(
              model.drawings,
              (drawing) => {
                let name = drawing[0];
                let option = listPrepend($attr.value(name), $List$Empty$const);
                let _block;
                let $ = name === model.selected;
                if ($) {
                  _block = listPrepend($attr.selected(true), option);
                } else {
                  _block = option;
                }
                let option$1 = _block;
                return $html.option(option$1, name);
              },
            ),
            listPrepend(
              $html.option(
                listPrepend($attr.value(new_drawing), $List$Empty$const),
                "New drawing…",
              ),
              $List$Empty$const,
            ),
          ),
        ),
        $List$Empty$const,
      ),
    ),
  );
}

function view_controls(model) {
  return $html.div(
    listPrepend($attr.class$("controls"), $List$Empty$const),
    listPrepend(
      view_drawing_menu(model),
      listPrepend(
        $html.div(
          listPrepend($attr.class$("controls-row"), $List$Empty$const),
          listPrepend(
            view_shape_slider(model),
            listPrepend(
              view_speed_slider(model),
              listPrepend(view_reset(), $List$Empty$const),
            ),
          ),
        ),
        $List$Empty$const,
      ),
    ),
  );
}

function view_game_over(model) {
  let $ = model.over;
  if ($) {
    return $html.div(
      listPrepend($attr.class$("game-over"), $List$Empty$const),
      listPrepend(
        $html.p(
          $List$Empty$const,
          listPrepend(
            $html.text(
              (() => {
                let $1 = model.score >= 3;
                if ($1) {
                  return "You win";
                } else {
                  return "Game over";
                }
              })(),
            ),
            $List$Empty$const,
          ),
        ),
        listPrepend(
          $html.button(
            listPrepend(
              $attr.class$("icon-btn"),
              listPrepend(
                $event.on_click(Msg$PlayAgain$const),
                $List$Empty$const,
              ),
            ),
            listPrepend($html.text("Play again"), $List$Empty$const),
          ),
          $List$Empty$const,
        ),
      ),
    );
  } else {
    return $element.none();
  }
}

function view_hud(model) {
  return $html.div(
    listPrepend($attr.class$("hud"), $List$Empty$const),
    listPrepend(
      $html.span(
        listPrepend($attr.class$("hud-lives"), $List$Empty$const),
        listPrepend(
          $html.text("Lives " + $int.to_string(model.lives)),
          $List$Empty$const,
        ),
      ),
      listPrepend(
        $html.span(
          listPrepend($attr.class$("hud-score"), $List$Empty$const),
          listPrepend(
            $html.text("Score " + $int.to_string(model.score)),
            $List$Empty$const,
          ),
        ),
        $List$Empty$const,
      ),
    ),
  );
}

function view_end_game(model) {
  let $ = model.playing;
  if ($) {
    return $html.button(
      listPrepend(
        $attr.class$("icon-btn end-game"),
        listPrepend($event.on_click(Msg$PlayAgain$const), $List$Empty$const),
      ),
      listPrepend($html.text("End game"), $List$Empty$const),
    );
  } else {
    return $element.none();
  }
}

function view_reveal_code(model) {
  let $ = model.code_open;
  if ($) {
    return $element.none();
  } else {
    return $html.button(
      listPrepend(
        $attr.class$("icon-btn reveal-code"),
        listPrepend(
          $attr.attribute("title", "Show code"),
          listPrepend($event.on_click(Msg$ToggleCode$const), $List$Empty$const),
        ),
      ),
      listPrepend($html.text("⟩"), $List$Empty$const),
    );
  }
}

function view_anim(model) {
  return $html.div(
    listPrepend($attr.class$("canvas-area"), $List$Empty$const),
    listPrepend(
      view_reveal_code(model),
      listPrepend(
        $html.canvas(
          listPrepend(
            $attr.id("animation-canvas"),
            listPrepend($attr.class$("canvas"), $List$Empty$const),
          ),
        ),
        listPrepend(
          view_end_game(model),
          listPrepend(
            view_hud(model),
            listPrepend(
              view_game_over(model),
              listPrepend(
                view_controls(model),
                listPrepend(view_output(model), $List$Empty$const),
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

export function view(model) {
  let _block;
  let $ = model.code_open;
  if ($) {
    _block = "app";
  } else {
    _block = "app code-hidden";
  }
  let app_class = _block;
  return $html.div(
    listPrepend($attr.class$(app_class), $List$Empty$const),
    listPrepend(
      $html.div(
        listPrepend($attr.class$("code-col"), $List$Empty$const),
        listPrepend($editor.view_panel(Msg$ToggleCode$const), $List$Empty$const),
      ),
      listPrepend(view_anim(model), $List$Empty$const),
    ),
  );
}

export function main() {
  let app = $lustre.application(init, update, view);
  let $ = $lustre.start(app, "#app", undefined);
  if (!($ instanceof Ok)) {
    throw makeError(
      "let_assert",
      FILEPATH,
      "app",
      501,
      "main",
      "Pattern match failed, no pattern matched the value.",
      {
        value: $,
        start: 15697,
        end: 15746,
        pattern_start: 15708,
        pattern_end: 15713
      }
    )
  }
  return undefined;
}
