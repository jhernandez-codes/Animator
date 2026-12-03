//// Animator -- an application for program-generated drawings.

import builtins
import data.{Library}
import drawing
import editor
import errors
import gleam/float
import gleam/int
import gleam/list
import gleam/result
import gleam/string
import lustre
import lustre/attribute as attr
import lustre/effect.{type Effect}
import lustre/element.{type Element}
import lustre/element/html
import lustre/event
import parser
import render.{type RenderPath}
import shape.{type Path}

/// Your app's public address, once you've deployed it in Problem 13, such as
/// "https://your-username.github.io/animator/".
pub const public_url = "https://jhernandez-codes.github.io/Animator/"

/// Set to True if you would like your app's URL included in the course gallery.
pub const include_app_in_gallery = False

/// A link to your video from Problem 14, which anyone with the link can watch.
pub const video_url = ""

/// Set to True if you would like your video included in the course gallery.
pub const include_video_in_gallery = False

const default_code = "fn draw(shape_slider: Int) -> List(Path) {\n  [Path(Line(Point(0, 0), Point(100, 100)), 0, 10, 2)]\n}\n"

// Stroke colour handed to render_path. The canvas background is near-black.
const stroke_color = "#e8d8b0"

// shape_slider is an Int in this range. Speed is a multiple of normal speed:
// 1 is normal, 0 pauses, and a negative rate plays the drawing backward.
const initial_shape = 0
const initial_speed = "1"

// The menu value for "create a drawing", which is not itself a drawing name.
const new_drawing = "new-drawing"

// ── Model ──────────────────────────────────────────────────────────────────────

pub type Model {
  Model(
    // The code in the editor.
    source: String,
    // Whether the code editor is shown.
    code_open: Bool,
    output: String,
    // The Int passed to draw as shape_slider, in [0, 100].
    shape_slider: Int,
    // The speed slider's value, kept as the input string so dragging stays put.
    speed: String,
    // Saved drawings, and the name of the one open in the editor.
    drawings: List(#(String, String)),
    selected: String,
    // Balls left before the drop game ends, and baskets made (a win at 3).
    lives: Int,
    score: Int,
    over: Bool,
    // True only while a drop is underway, so End game stays off the start screen.
    playing: Bool,
  )
}

pub type Msg {
  SetCode(String)
  SetShape(String)
  SetSpeed(String)
  SelectDrawing(String)
  AddDrawing(String)

  // Layout controls
  ToggleCode
  // Play the current drawing again from an empty canvas.
  ResetClock
  // lives, score, whether the drop has ended, and whether one is underway.
  Game(Int, Int, Bool, Bool)
  PlayAgain
}

// ── Init ───────────────────────────────────────────────────────────────────────

pub fn init(_flags: Nil) -> #(Model, Effect(Msg)) {
  let library = data.load()
  let source = source_named(library.drawings, library.selected)
  #(
    Model(
      source: source,
      code_open: True,
      output: "",
      shape_slider: initial_shape,
      speed: initial_speed,
      drawings: library.drawings,
      selected: library.selected,
      lives: 5,
      score: 0,
      over: False,
      playing: False,
    ),
    // Effects that happen automatically at the start go here.
    effect.batch([
      editor.mount(source, SetCode),
      effect.from(fn(dispatch) { dispatch(SetCode(source)) }),
      effect.from(fn(_) { apply_speed(initial_speed) }),
      effect.from(fn(dispatch) {
        render.watch_game(fn(lives, score, over, playing) {
          dispatch(Game(lives, score, over, playing))
        })
      }),
    ]),
  )
}

// Parse and evaluate a draw function at the given shape-slider value, returning
// the rendered paths on success, or a human-readable message on failure.
fn run_source(shape_slider: Int, source: String) -> Result(List(Path), String) {
  case parser.parse_program(source, builtins.global_frame()) {
    Error(msg) -> Error(msg)
    Ok(program) ->
      drawing.try_draw(shape_slider, program)
      // Convert Error(EvalError) to Error(String) with a useful error message.
      |> result.map_error(errors.error_message)
  }
}

// ── Update ─────────────────────────────────────────────────────────────────────

pub fn update(model: Model, msg: Msg) -> #(Model, Effect(Msg)) {
  case msg {
    ToggleCode -> #(Model(..model, code_open: !model.code_open), effect.none())
    ResetClock -> #(model, effect.from(fn(_) { render.reset_clock() }))
    Game(lives, score, over, playing) -> #(
      Model(..model, lives: lives, score: score, over: over, playing: playing),
      effect.none(),
    )
    PlayAgain -> #(model, effect.from(fn(_) { render.restart_game() }))

    // After each keystroke in the editor, evaluate user code and report errors.
    // The open drawing's source is written back into the saved library.
    SetCode(text) -> {
      let drawings = write_source(model.drawings, model.selected, text)
      let #(next, draw) = evaluate(Model(..model, drawings: drawings), text)
      #(next, effect.batch([draw, save_library(next)]))
    }

    SelectDrawing(name) ->
      case name == new_drawing {
        True -> #(
          model,
          effect.from(fn(dispatch) {
            dispatch(AddDrawing(data.prompt_drawing_name()))
          }),
        )
        False -> open_drawing(model, name)
      }

    // A blank name is the prompt's cancel. An existing name is opened. A new
    // name starts from the small default drawing.
    AddDrawing(name) ->
      case string.trim(name) {
        "" -> #(model, effect.none())
        name ->
          case list.key_find(model.drawings, name) {
            Ok(_) -> open_drawing(model, name)
            Error(_) -> {
              let drawings =
                list.append(model.drawings, [#(name, default_code)])
              open_drawing(Model(..model, drawings: drawings), name)
            }
          }
      }

    // A new shape_slider re-runs draw. The clock keeps running, same as an edit.
    SetShape(raw) ->
      case int.parse(raw) {
        Error(_) -> #(model, effect.none())
        Ok(n) -> evaluate(Model(..model, shape_slider: n), model.source)
      }

    // Speed only changes the clock rate. It does not re-run draw.
    SetSpeed(raw) -> #(
      Model(..model, speed: raw),
      effect.from(fn(_) { apply_speed(raw) }),
    )
  }
}

// Re-run draw at the model's shape_slider. A failure leaves the last drawing
// on the canvas and shows the message in the banner.
fn evaluate(model: Model, source: String) -> #(Model, Effect(Msg)) {
  case run_source(model.shape_slider, source) {
    Ok(paths) -> #(
      Model(..model, output: "", source: source),
      show_drawing(render_paths(paths)),
    )
    Error(msg) -> #(
      Model(..model, output: msg, source: source),
      effect.none(),
    )
  }
}

fn source_named(drawings: List(#(String, String)), name: String) -> String {
  case list.key_find(drawings, name) {
    Ok(source) -> source
    Error(_) -> default_code
  }
}

fn write_source(
  drawings: List(#(String, String)),
  name: String,
  source: String,
) -> List(#(String, String)) {
  list.map(drawings, fn(drawing) {
    case drawing.0 == name {
      True -> #(name, source)
      False -> drawing
    }
  })
}

fn open_drawing(model: Model, name: String) -> #(Model, Effect(Msg)) {
  let source = source_named(model.drawings, name)
  let model = Model(..model, selected: name, source: source)
  // A saved drawing may not parse or evaluate. Show its code and the error,
  // and leave the canvas empty. A drawing that does run is shown as usual.
  case run_source(model.shape_slider, source) {
    Error(msg) -> {
      let model = Model(..model, output: msg)
      #(
        model,
        effect.batch([
          editor.mount(source, SetCode),
          clear_drawing(),
          save_library(model),
        ]),
      )
    }
    Ok(_) -> #(
      model,
      effect.batch([
        editor.mount(source, SetCode),
        effect.from(fn(dispatch) { dispatch(SetCode(source)) }),
      ]),
    )
  }
}

fn clear_drawing() -> Effect(Msg) {
  effect.from(fn(_) { render.set_drawing([]) })
}

fn save_library(model: Model) -> Effect(Msg) {
  effect.from(fn(_) {
    data.save(Library(selected: model.selected, drawings: model.drawings))
  })
}

fn apply_speed(raw: String) -> Nil {
  case parse_rate(raw) {
    Ok(rate) -> render.set_speed(rate)
    Error(_) -> Nil
  }
}

// The slider sends "1" and "-2" as well as "0.5". float.parse only accepts a
// decimal point, so whole numbers are read as ints.
fn parse_rate(raw: String) -> Result(Float, Nil) {
  case float.parse(raw) {
    Ok(rate) -> Ok(rate)
    Error(_) ->
      case int.parse(raw) {
        Ok(n) -> Ok(int.to_float(n))
        Error(_) -> Error(Nil)
      }
  }
}

// ── View ──────────────────────────────────────────────────────────────────
//
// Two side-by-side panes: the code editor on the left and its rendered output on
// the right. The code column can be hidden to expand the right pane.

pub fn view(model: Model) -> Element(Msg) {
  let app_class = case model.code_open {
    True -> "app"
    False -> "app code-hidden"
  }
  // The code column still exists even when hidden (CSS collapses it) so the
  // mounted CodeMirror editor keeps its state across show/hide.
  html.div([attr.class(app_class)], [
    html.div([attr.class("code-col")], [
      editor.view_panel(ToggleCode),
    ]),
    view_anim(model),
  ])
}

// Turn each evaluated Path into the record the canvas drawer animates: a
// polyline plus the start and end times that act as its keyframes.
fn render_paths(paths: List(Path)) -> List(RenderPath) {
  list.map(paths, fn(path) { render.render_path(path, stroke_color) })
}

// Replace the paths being animated. The clock keeps running, so an edit made
// after the drawing has finished shows the new shape complete. ResetClock
// plays it from the start.
fn show_drawing(frames: List(RenderPath)) -> Effect(Msg) {
  effect.from(fn(_) { render.set_drawing(frames) })
}

fn view_anim(model: Model) -> Element(Msg) {
  html.div([attr.class("canvas-area")], [
    view_reveal_code(model),
    html.canvas([attr.id("animation-canvas"), attr.class("canvas")]),
    view_end_game(model),
    view_hud(model),
    view_game_over(model),
    view_controls(model),
    view_output(model),
  ])
}

// A parse or evaluation failure, as a strip across the top of the canvas.
// The last successful drawing keeps playing underneath.
fn view_output(model: Model) -> Element(Msg) {
  case model.output {
    "" -> element.none()
    text ->
      html.p(
        [
          attr.class("error-banner"),
          attr.attribute("role", "status"),
        ],
        [html.text(text)],
      )
  }
}

fn view_end_game(model: Model) -> Element(Msg) {
  case model.playing {
    False -> element.none()
    True ->
      html.button(
        [attr.class("icon-btn end-game"), event.on_click(PlayAgain)],
        [html.text("End game")],
      )
  }
}

fn view_hud(model: Model) -> Element(Msg) {
  html.div([attr.class("hud")], [
    html.span([attr.class("hud-lives")], [
      html.text("Lives " <> int.to_string(model.lives)),
    ]),
    html.span([attr.class("hud-score")], [
      html.text("Score " <> int.to_string(model.score)),
    ]),
  ])
}

fn view_game_over(model: Model) -> Element(Msg) {
  case model.over {
    False -> element.none()
    True ->
      html.div([attr.class("game-over")], [
        html.p([], [
          html.text(case model.score >= 3 {
            True -> "You win"
            False -> "Game over"
          }),
        ]),
        html.button(
          [attr.class("icon-btn"), event.on_click(PlayAgain)],
          [html.text("Play again")],
        ),
      ])
  }
}

fn view_controls(model: Model) -> Element(Msg) {
  html.div([attr.class("controls")], [
    view_drawing_menu(model),
    html.div([attr.class("controls-row")], [
      view_shape_slider(model),
      view_speed_slider(model),
      view_reset(),
    ]),
  ])
}

fn view_drawing_menu(model: Model) -> Element(Msg) {
  // The select is not inside the label. A click on an option inside a label
  // is also a click on the label, and the browser throws the choice away.
  html.div([attr.class("control")], [
    html.label(
      [attr.for("drawing-select"), attr.class("control-label")],
      [html.text("drawing")],
    ),
    html.select(
      [
        attr.id("drawing-select"),
        attr.value(model.selected),
        attr.attribute("data-test-id", "drawing-select"),
        event.on_change(SelectDrawing),
      ],
      list.append(
        list.map(model.drawings, fn(drawing) {
          let name = drawing.0
          let option = [attr.value(name)]
          let option = case name == model.selected {
            True -> [attr.selected(True), ..option]
            False -> option
          }
          html.option(option, name)
        }),
        [html.option([attr.value(new_drawing)], "New drawing…")],
      ),
    ),
  ])
}

fn view_shape_slider(model: Model) -> Element(Msg) {
  html.label([attr.class("control")], [
      html.span([attr.class("control-label")], [html.text("shape")]),
      html.input([
        attr.type_("range"),
        attr.min("0"),
        attr.max("100"),
        attr.step("1"),
        attr.value(int.to_string(model.shape_slider)),
        attr.attribute("data-test-id", "shape-slider"),
        event.on_input(SetShape),
      ]),
      html.span([attr.class("control-value")], [
        html.text(int.to_string(model.shape_slider)),
      ]),
    ])
}

fn view_speed_slider(model: Model) -> Element(Msg) {
  html.label([attr.class("control")], [
      html.span([attr.class("control-label")], [html.text("speed")]),
      html.input([
        attr.type_("range"),
        attr.min("-2"),
        attr.max("2"),
        attr.step("0.1"),
        attr.value(model.speed),
        attr.attribute("data-test-id", "speed-slider"),
        event.on_input(SetSpeed),
      ]),
      html.span([attr.class("control-value")], [html.text(model.speed)]),
    ],
  )
}

fn view_reset() -> Element(Msg) {
  html.button(
    [
      attr.class("icon-btn reset-clock"),
      attr.attribute("title", "Reset"),
      event.on_click(ResetClock),
    ],
    [html.text("↺")],
  )
}

// The button that brings the code column back, overlaid on the top-left of the
// right pane. Nothing is rendered while the column is already showing (its own
// header holds the button that hides it).
fn view_reveal_code(model: Model) -> Element(Msg) {
  case model.code_open {
    True -> element.none()
    False ->
      html.button(
        [
          attr.class("icon-btn reveal-code"),
          attr.attribute("title", "Show code"),
          event.on_click(ToggleCode),
        ],
        [html.text("⟩")],
      )
  }
}

// ── Main ───────────────────────────────────────────────────────────────────────

pub fn main() -> Nil {
  let app = lustre.application(init, update, view)
  let assert Ok(_) = lustre.start(app, "#app", Nil)
  Nil
}
