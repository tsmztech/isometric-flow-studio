---
name: ifs-diagram
description: Make or change an isometric step-by-step diagram in this folder from a prompt, a script, or an existing diagram (a picture or Mermaid). Confirms a project name, writes projects/<name>/scene.json, checks it, builds its page as a single HTML file and hands over a link to it and, when asked, renders it to video. Everything made for a project stays in its folder. Use when the user asks for a diagram, a flow or an explainer of how something works, gives an architecture diagram to redraw, asks to change one that is in projects/, or asks for a video of one.
---

# Diagram

You turn a prompt, a script or an existing diagram into a diagram that plays step by step. A diagram is one data file, `projects/<name>/scene.json`. You write that file and nothing else: no drawing code, no viewer code, no new element kinds.

Every project has a folder of its own, `projects/<name>/`, and everything made for it stays there, so that projects never mix:

- `scene.json`: the diagram, which you write;
- `check/`: the check's pictures;
- `site/<name>.html`: the diagram's page, one file that opens in any browser on its own;
- `narration.json` and `narration/`: what is spoken in a video, and the recordings;
- `video/`: the videos, and in `video/frames/` the frames you take from them to look at.

The commands write all but the first. Put nothing that belongs to a project anywhere else.

Read `scene-format.md`, which is beside this file (`.claude/skills/ifs-diagram/scene-format.md`), in full before you write anything. It is the guide to the format and this skill does not repeat it. You need not read the framework's type file, `node_modules/isometric-flow-studio/src/lib/scene/types.ts`, as well: open it only when the guide leaves a question about a field open, or the check names a field you do not know. If the two disagree, the type file is right.

## The order of work

Do these in order. Do not skip the plan, and do not hand over before the check.

**Every question with predefined answers is asked with Claude Code's question tool** (`AskUserQuestion`), never in text, so that the person picks an answer and types nothing: the video's sizes and theme, whether to take a wording, and any other choice you put to the person from a fixed set. Put your recommended answer first, marked "(Recommended)". The dialog's own "Other" takes an answer in the person's words. Ask in text only when the tool is not there, when the answer can only be free words, or for the plan (see section 2). Whenever you do use the dialog, anything the person must read to answer goes into the question and its options themselves, never into text before the call: that text may not be shown.

**What you say to the person is short and has a fixed form.** Sections 2, 5 and 6 give the five messages: the plan, the handover, "Updated" after a change, the video's sizes, the video. Send each as it is written there, with the names and numbers filled in, and add nothing round it: no account of how you worked, no rounds of checking, no list of what you replaced. The person gets the rest by asking for **details**; see "Details, when asked".

1. **Read the input.** Decide whether it is a prompt (you choose the steps), a script (the steps are already in its words) or an existing diagram (the parts and lines are given, the steps are not).
2. **Show the plan as a small Mermaid diagram and propose a project name**, and wait for the person to say go or to correct it.
3. **Write the scene** in the project's folder.
4. **Check it**, look at the pictures, change the scene, and check again until it is good.
5. **Hand over**: build the page with `npx ifs page <name>` and send the short fixed message with a link to the file.
6. **Make a video** when the person asks for one. The page they reviewed is the website; a video is the one thing more to make, and the handover says so.

To change a project that exists, read its `scene.json`, say in one line what you will change (`**Changing <name>:** <what>.`), and without waiting for an answer change it in the same turn (the line is text before your tool calls, not a message to wait after), check it as section 5 says under "After a change", and send the short "Updated" message given there in place of the full handover.

Asked only for a video of a project that exists, go straight to 6. You write no scene then, so you need not read the format's guide first. Leave the scene as it is, even where it was written under earlier rules than these (a key with other words, lines with no words beside them): the person asked for a video, not a change. If `projects/<name>/site/<name>.html` is missing, build it with `npx ifs page <name>` after rendering, so that the project has its page; say nothing of it.

## 1. Reading the input

- **A prompt** says what to show. You choose the elements, the joins and the steps. If it names parts or a number of steps, keep to them exactly: count them. A part the prompt implies without naming ("looks up the name" implies DNS) may be added, and is noted as assumed. A prompt that asks only how something works gets the path where all goes well; note as assumed that the failures are left out. A prompt that names one side of a choice ("falls back to the database on a miss") gets that side drawn and nothing padded on: say the other side in the text of the step where the two part, and note it as assumed. Draw both sides only when the prompt names both. A list of things that happen is not a number of steps: it fixes what must be shown, and you may still join two of them in one step or split one. The order in which the prompt lists them is the order in which they happen, unless it says otherwise. Something the prompt implies as the outcome without listing it (the push service is asked, so the phone is notified) may come after the last thing listed, so that the story ends on what the prompt asks about ("reaches my phone") and not on a side matter. For a prompt, and for an existing diagram, write an `intro` of two or three sentences that says what this is about, and a `subtitle` and a `keyPoint` where they add something, as the guide says; the rule against them is for a script alone. The sizes under Limits are an aim for a prompt that leaves the size open, never a reason to add parts the prompt does not imply.
- **A script** is text someone will read or hear beside the diagram. Its order is the order of the steps. Each step's `text` is the script's own words for that part, cut only where they would not fit (two short paragraphs for one step). Do not reorder it, and do not add claims it does not make. Where the script names something that happens without saying what sets it off, the picture still needs a line: choose the likeliest sender and note it as assumed. One paragraph is usually one step; split a paragraph in which two separate things happen. A split may change punctuation and a capital letter ("; a worker" becomes ". A worker") and no word. A step whose words lean on the step before ("When it is not") stays as it is: the steps are read in order. The script gives the steps' text and nothing else, so the rest is yours: the `title` is the script's own title when it has one and otherwise a few words of yours for what it tells; each step's `title` is yours, in the script's words where they fit. The `intro` is the script's opening when it has one, a paragraph that says what this is about before anything happens; when the first paragraph is already something happening, write no `intro`, and say under Good to know at the handover that a video of it would open on step 1 with no opening words. Write no `subtitle` and no `keyPoint`: they would be claims the script does not make.
- **An existing diagram** is a picture (a file such as `.png` or `.jpg`, or an image in the message) or a diagram written in Mermaid. It gives the parts, the lines and the groupings, and no steps. See "Reading an existing diagram" below.
- **Limits.** At most 15 elements and 12 steps. Groups and lines do not count. When nothing sets a size, aim for 6 to 9 elements and 5 to 8 steps. If the input needs more than the limit, say so under Assumed in the plan and propose what to merge or leave out.
- **Do not ask questions before the plan.** Where the input leaves something open, choose. The person corrects the plan, which is quicker than answering questions.

### Reading an existing diagram

Read all of it before you choose anything. Open a picture file with the Read tool. Read only what is there: do not add a part or a line because such systems usually have one, and do not correct the source. Where you cannot tell what it shows, say so.

- **Boxes.** Every box, cylinder, icon or named shape is a part. Take its name as written; shorten it only to fit two or three words, and keep the full name in the `description`. The shape and the name together suggest the kind (a cylinder named "Trips DB" is a database), but the name decides: a cylinder named "queue" is a queue. In Mermaid, the shape is in the brackets: `[(name)]` is a cylinder, `([name])` a rounded box that often stands for a person or a start, `[[name]]` a box with side bars.
- **Lines.** Every arrow is a line from its tail to its head. An arrow with a head at both ends, or two arrows between the same two parts, is one line: something goes out and an answer comes back. Write it as a plain one-way link, `from` the part that asks or acts first, and send a `reply` back along it in the step; do not use `"ends": "two-way"` for it. This holds too when the two are not a request and its answer (locations going up, offers coming down; a request, and later a poll for its result): still one link, `from` the part that acts first, with each thing sent in the step that tells of it, back along the line when it goes the other way. Each thing sent gets words of its own (section 3). Something that goes on beside the flow or is repeated (polling) is told once, in the step where its result first matters. A line with no arrowhead: choose the likelier direction and say so. A source's arrows show who calls whom, not what comes back, so sending an answer back along a line the source draws one-way adds nothing to the source; note as assumed which lines you took to carry an answer.
- **Line labels.** Keep every label the source gives, as the words of what is sent in the step that uses the line. Word it by what travels, as section 3 says (`price` for the source's "read price"), and shorten it to fit. On a line that carries a request and an answer, the source's word goes to the one it names (`drivers` is the answer) and the other gets words of yours; when shortening loses something, put the source's full words into that step's text. A line the source leaves without a label still gets words: choose them from the names at its ends and what the step tells. An answer you added gets words too.
- **Line styles.** If the source has a legend, it decides what dashed, dotted or coloured means. Without one, a dashed or dotted line (Mermaid `-.->`) most often means "not in step" or "sometimes"; choose which from the names at its ends and note it as assumed. Here "not in step" (an event, a message nobody waits for) is `dashed` and "sometimes" (an optional or fallback path) is `dotted`. A line the source draws solid stays solid, whatever section 3's common cases would make of it (a queue to its worker, an enqueue): those cases are for when you choose the style, and here the source has chosen. When the scene ends up with more than one line style, add the key of line styles that section 3 gives, with the source's legend's own words where it has one.
- **Groupings.** A frame drawn round several parts, or a Mermaid `subgraph`, is a group with the frame's title. Its members are the parts inside the frame, and nothing else. Leave the group's `kind` out, so that it is a tinted zone, however the source draws its frame: a dashed outline is hard to tell from dashed lines. A colour that marks a set of parts ("not ours") is not a group unless a frame is drawn; say under "Not drawn" in the plan what you did with it.
- **What is not a part.** A title, a legend, a note stuck on the diagram, a version mark, a comment. Read them: a legend explains the lines, and a note may say something the steps should tell or leave alone. They do not become elements. List them under "Not drawn" in the plan.
- **What you cannot read.** Text too small or blurred, a line whose end is hidden, a symbol you do not know. Do not guess silently. List each one and say what you took it for, or that you left it out.
- **Arrangement.** Note, for the placement, which way the source reads (left to right, top to bottom) and what stands left of, right of, above and below what.
- **More than the limit.** A source with more than 15 parts is not cut silently. Say how many it has and propose under Assumed in the plan which to merge or leave out.

The source has no steps. Propose them: follow the arrows from the part where the flow starts (a person, an app, whatever has no arrow into it), one step for each thing that happens. If the source holds two separate flows (questions being answered, and articles being loaded), say so and choose an order: the flow a person starts is the main path, and the diagram opens on the part that person starts from. The flow that prepares something is told in one step, placed just before the step in which the main path first uses what it prepared, with `focus` on its parts so that the rest stands back. Every part and every line of the source should take part in some step, or be noted as left out with the reason. The steps are your proposal and the least certain part of the plan, which is why their numbers are on its arrows.

## 2. The plan

Work the diagram out for yourself first: the parts with their kinds, the joins, the groups, the steps, what you replace, what you leave out and what you assume. Keep that; it is what you write the scene from and what you give when asked for details. Do not send it.

Send this, and only this:

````
I've read your request and worked out a plan for the diagram. This is the review step: nothing is built yet.

The sketch below is a Mermaid diagram of the plan. It shows the parts, how they are joined, and the order of the steps (the numbers on the arrows). The finished diagram will look different; this is only to check that the content is right.

**Plan: <title>**
<n> parts · <n> lines · <n> steps

```mermaid
flowchart LR
  P[Person] -->|1 my email| S[Sign-in page]
  S -->|2 email| A[Account service]
  subgraph Site
    A -->|2 email, 2 account| D[(Accounts database)]
    A -->|3 token| T[(Token store)]
  end
  A -->|4 reset link| E[Email provider]
```

**Assumed:** <one or two lines>

**Not drawn:** <only for an existing diagram: what of the source is not in the plan>

**Project name:** `<name>` (everything goes in `projects/<name>/`)

**Your turn**
- **Looks right:** reply **go** and I'll build it.
- **Something is off:** tell me what to change, the project name included.
````

**The plan is the last thing in its turn.** Send it as your whole message and stop: call no tool after it, the question tool included. In the Claude app, text that is followed by a question dialog in the same turn is cut down to a one-line summary, and the person would see the question without the plan or its diagram. So this one question is answered in text, and the message ends with the "Your turn" lines above.

- **The Mermaid diagram** is the plan: one box for each part with its label, a cylinder `[(name)]` for a store (a database, a cache, file storage) and a plain box for everything else, a queue and a search index included, one arrow for each line, a `subgraph` for each group. An arrow's label starts with the number of the step that first uses it, then the words that will stand beside the line in that step: the same words, letter for letter, that you write in the scene, chosen as section 3 says. When the line carries something else as well, an answer in the same step or a second thing in a later one, add its number and words after a comma: `2 site name, 2 IP address` or `1 open link, 5 redirect`. Every arrow that carries something has words here. If one does not fit when you build, a shorter way to say the same thing (`order` for `order placed`) needs no mention; a word for something else goes under Good to know at the handover. Draw a line that will be dashed or dotted with `-.->`. Keep it valid Mermaid: plain ids, and no brackets, quotes or upright bars inside a label; a slash is fine (`2 POST /exports`).
- **The line of numbers** counts what the sketch shows: its boxes, its arrows and the steps. A line that splits to two parts is one link in the scene and two arrows here: count the arrows, so the number may differ from the check's.
- **Assumed** is two sentences at most, and holds only what would surprise the person in the finished diagram: that only the path where all goes well is drawn, a part you added or merged, something over the limits that you left out. Leave the line out when there is nothing. Replaced kinds and small choices are not said here. For an existing diagram there is more to say, so Assumed may be a list of up to four short bullets instead: what a dashed or dotted line was taken to mean, which lines were taken to carry an answer, what could not be read and what it was taken for, and that the steps are your proposal.
- **Not drawn** is one line, for an existing diagram only: the source's title, legend, notes and comments, a marking colour, and any part or line you left out, each in a word or two. Leave the line out when there is nothing, and always for a prompt or a script.
- **Project name**: always propose one, lower-case words joined by hyphens, two or three words that say what the diagram shows (`one-time-code`, `photo-upload`). The name is the project's folder and the name of its page's file and of its videos, so it is the person's to choose. If the person gave a name in their first message, use it (in lower case with hyphens). If `projects/<name>/` exists already and the person did not ask to change it, propose another, without remarking on it: other words for the same thing (`search-suggestions` for `search-suggest`), and a number on the end (`-2`) only when no other words fit.
- **For an existing diagram**, the form is the same. The Mermaid shows what you read, with your proposed step numbers on the arrows; what you could not read goes under Assumed, and what of the source is not drawn under Not drawn.

Then wait. Write nothing until the person has said go or you have applied their corrections; after a correction, send the plan again in the same form. An answer that corrects the plan and does not mention the name confirms the name. A go that comes with another name and nothing else ("go, but call it X") is a go: take the name and build, without sending the plan again. To change a project that exists, its name is settled: do not ask again, and say in one line what you will change in place of the plan.

### Choosing kinds

- Use the kind whose meaning in the guide matches what the thing is, not the one that looks nearest.
- When no kind fits, take the nearest one whose meaning is still true (a CRM is a `saas-app`), or `block` with a label. List every such case under "Replaced", with the reason.
- A person who acts in the flow is an element (`person`, `mobile-phone`, `browser`). Something a person does without a line, such as reading a code off one screen and typing it into another, is told in the step's `text`; the two devices are separate elements.
- Never write a kind that is not in the guide's list, and never invent a field.

## 3. Writing the scene

Follow the guide. Beyond it:

- Write a flow that reveals itself: the guide's section "Revealing a flow step by step". Only the starting element is visible at the start.
- Every element has a `label` and a `description`. Every link has an `id`. Every step has `name`, `title`, `text` and `beats`.
- A request and its answer share one link: send a `reply` back along it. Never add a second link for the way back. The same link may carry something forwards again in a later beat or step.
- When one element sends the same thing to several others at once, use one link with a list in `to`. When several send to one, a list in `from`. A send along such a link goes to every end. So use separate links when the sends happen in different steps, and when only one of several is chosen (a load balancer picking one server).
- A part may have a line nothing travels on, such as the server that was not picked. Say in a step's `text` that it takes no part.
- **Everything a step sends has words beside its line**: a `label` on the sending, `{ "along": "lookup", "label": "site name" }`. No line that carries something goes without, and the check names each one that does. The words are there only while the line is active, so they do not pile up: a step shows its own and no others. Judge crowding step by step, never by how many there are in the scene.
- **Name the thing that travels**, in one to three words and about ten letters or fewer: `IP address`, not `returns the IP address`; `price`, not `read price`. Use words the step's text uses, so that eye and ear meet. When what travels has no name of its own, a short request reads well: `get text`, `sign in`. Not `request`, `data` or `response`, which say nothing the arrow does not.
- **An answer has words of its own**, for what comes back: `site name` out, `IP address` back. Write the same word both ways only when it is the same thing (`page` asked for and `page` returned).
- Use the link's own `label` in place of the sendings' only when the line carries the same thing every time. A link nothing is sent along needs none; one that says what the line is (`HTTPS`) stays there all the time, so give it only when that matters.
- Longer words are set on two lines or push parts apart. When words do not fit, first find shorter ones that say the same (`order` for `order placed`), then put that pair of parts four apart. The meaning comes first: do not trade a word that says what travels for a vaguer one (`booking` for `slot`, `parcel` for `box`) only to bring a part's name back below it. A name beside or above its part, clear of lines and other names, is the better price. Never leave them out silently: if a line has to stay without words, that is a bullet under Good to know.
- Choose a line's style by what it means, as the guide's table of `line` says: solid for a call or a request, `dashed` for a message nobody waits for, `dotted` for a path taken only sometimes. Most diagrams need only solid. A solid line need not show its answer: send a `reply` only when the story tells of the answer. Three cases that come up often: a lookup made only on a cache miss is `dotted` even though it is answered, because "only sometimes" is what sets it apart; a worker that takes jobs from a queue is a `dashed` line `from` the queue to the worker, the way the job travels; a write that the story does not wait on is `dashed`, and a write whose answer is simply not told is solid. A notification pushed to a device is solid unless the input says that nobody waits for it.
- When the scene ends up with more than one line style, add a key so that the picture says what each means. List the line styles in use and nothing else, whatever the input was: `"legend": { "tones": {}, "lines": { "solid": "Call or request", "dashed": "Message, not waited for", "dotted": "Only sometimes" } }`, leaving out a style the scene does not use. Use these words, which are true of any diagram, unless a source's own legend gives others. The empty `tones` leaves the colours out of the key; with them the key has six to eight rows and is larger than a small diagram. The key is drawn in the lower left corner of the view and stays there in every step.
- When two sets of lines would have the same style and run close together (events fanning out, and writes to a log), give one set another `line` style so they can be told apart, and keep a note of it for the details.
- Show a group in the step where its last member appears. Showing it earlier draws the whole area with empty floor in it. Show it earlier only when entering the area is what the step is about, or when the group holds more than half of all the parts: then show it in the step where the flow first reaches one of its members. Its area is then drawn with empty floor in it for a few steps; that is expected and nothing to report.
- Show a part, and the line to it, in the step that first tells of it and not before. A link with several ends appears whole, so when a step tells of only one of its ends, write separate links. A line between two parts that are both there already, told of in a later step, would be drawn as soon as its second end appears: give that link `"hidden": true` and `show` it in its step.
- An element's `label`: two or three words. A step's `name`: at most 14 letters.
- Use `fail` and `restore` for a step that goes wrong, and `focus` to show that only part of the picture takes part. A step that shows nothing new and sends along a line already used looks like the step before it: give it `focus` on the parts it is about, or tell it in the step before.
- Write no `camera` unless a step has to close in on a part.

### Placing the elements

Placement decides whether the picture reads. Lines run along the two grid directions only, so two joined elements that share an `x` or a `y` get a straight line, and two that share neither get a bend. Work in this order:

1. **Find the main path**: the longest chain of joins the story follows from its start. When the story comes back to where it began (a request and, steps later, its answer), the main path is the way out, from the start to the part the story turns at; rule 11 lays out the rest. When no chain is longer than the others (one part in the middle that everything else is joined to), the main path runs from the part the story starts at, through the middle one, to the part the story is most about. Put it in one row, along `x`, three tiles apart: `[0, 0]`, `[3, 0]`, `[6, 0]`.
2. **Hang side parts off the element they are joined to**, on the other axis: at the same `x`, with `y` three more or three less. A store beside its service, an outside party beside the service that calls it.
3. **A part joined to two others** goes where it shares a row with one and a column with the other, so both lines are straight or have one bend.
4. **One to many, or many to one** (a split, a join, or separate lines from one part to several): when the one has four joins or fewer in all, on separate lines, rule 2 is enough: one part on each side of it, a cross, and every line is straight. Otherwise put the several in one row or column, three apart, and the one beside that row, opposite its middle member. Not at the end of the row: the lines from the far members would have to go round the near ones. With only two on one line that splits or joins, put them either side of the one, with the tile between them empty: the line forks there. With only two on separate lines, put one in line with the source and the other to its side.
5. **A part with more than four joins** has to have a line with bends, because a tile has four sides. Choose the join that matters least to the story for it. Its line will have two bends and run through the empty lanes between tiles; that is expected, and the aim of one bend does not apply to it.
6. **Parts the story joins without a line** (a phone a person reads a code from, and the page they type it into) stand next to each other. Fold the main path so that they do.
7. **Groups**: each group's members stand in one rectangle of the grid with no other element inside it; tiles left empty inside it are fine. Put two groups side by side along the main path, with the join between them on the main path. An outside party stands outside every group, next to the member that calls it, so that member has to stand on the edge of its group with the outside party beyond it. On a loop (rule 11) the rectangle comes first: an outside party may then stand a tile or two further from its caller, with one bend in its line.
8. **Keep it compact and not a strip.** The picture is about twice as wide as it is high whatever you do; what you control is how large the parts are drawn, and that depends on how many tiles the floor spans along `x` and `y` together. A single row of more than five elements is a strip: fold the path into two rows, or move side parts off the row. Put side parts on both sides of the main path, some at negative `y` and some at positive, and not two on the same side next to each other where their labels would meet.
9. **Nothing stands between two joined elements** in their row or column: the line would have to go round it. Two joined elements that share neither a row nor a column get a line with one bend only if one of the two corner tiles between them is empty, so keep one free.
10. **Leave room for the names.** A part's name is written below it on the screen, which on the grid is the space towards larger `x` and larger `y`. A bent line or a line label in that space pushes the name aside or above the part. So send a bent line round the other side where there is a choice, and keep the words beside a line short. A line keeps room for its longest words in every step, also while they are away, so a name moves aside for words that a picture does not show. When lines leave one part towards larger `x` and towards larger `y` both, the words beside them can push the part's name above it, under its neighbour's: take shorter words, or stand one of the two parts four tiles away. A long name can also lie on the line that leaves its own part towards larger `x`, hiding most of a short line: put that pair four or five tiles apart, so that the line is longer than the name.
11. **When the story comes back to a part it passed earlier** (storage is written to, then read from three steps later), the path is a loop and cannot be one row. Fold it: lay the loop out as a rectangle, so that each part shares a row or column with the next and the last stands in line with the first. A loop with an odd number of parts has one line with a bend.

12. **From an existing diagram, keep its arrangement where the grid allows.** The source's reading direction becomes the main path's row: what the source reads left to right or top to bottom runs along `x`. What stands to one side of the main path in the source stands on that side here, and two parts that are neighbours in the source stay neighbours. This is a hint and the rules above win: a source drawn in five rows becomes two or three, diagonal lines become straight ones, and a part the source put far away because the page was full comes next to what it is joined to. Do not copy distances. A source with a line from one of its last parts back to its first (a notifier that reaches the apps at the top) is a loop: rule 11 comes before this one, and the part that reaches back stands on the edge of its group, facing the parts it reaches. Keep a note of where you left the source's arrangement and why, for the details.
13. **Two parts that each reach the same two others** (a gateway and a notifier that both reach the rider's app and the driver's app) make a ring of four. Put the four at the corners of a rectangle, the two that reach at opposite corners, and no line crosses. When a group's edge or a line that splits (rule 4) will not let you, try one other arrangement before you give up: move what hangs off the ring to another side of it (the parts a notifier is fed by beside the main path and not below it), so that the part that reaches back stands next to the two it reaches. If that leaves a crossing too, it stays whatever you move: accept it and report it. Two tries, and no more rounds on it.

Before you run the check, draw the grid for yourself as a small table of ids by `x` and `y`, and read every link off it: same row, same column, or a bend. Fix what you can see there first. It is quicker than a round of pictures.

## 4. The check

```
npx ifs check <name>
```

It prints a report and writes a picture of every step to `projects/<name>/check/`: `whole.png` with everything there, then `step-01.png` and so on, each step as it rests when it is over. Add `--no-pictures` for the report alone while you are still moving tiles. The command also takes a path to any `.json` file, so you can try a placement in a copy outside `projects/` before you change the project. A copy's pictures go to `check/<the file's name>/` at the top of this folder: the one thing of a project's that is made outside its folder, which is why you delete that one folder when you are done. Other folders in `check/` are not yours: leave them.

Read the report from the top:

- **"Wrong in the scene"** must say "nothing". These are errors: the command ends with 1 and the page lists them. Fix them first.
- **"Text over text"** and **"Text over another element"** should say "none". Give the parts more room: move them apart, or move the part whose label is covered.
- **"Lines"**: one row for each line, with its bends, then how far it runs and the shortest it could be (`1.8 tiles for 2`). The two numbers are close on a good line; a line that runs much further than it could has gone round something. Aim for no bends on the main path and at most one bend elsewhere. The report names a line only from three bends up, so read this table yourself for lines with two.
- **"Worth a look"**: lines that cross, lines that wind or go a long way round, rows the layout had to add, a floor that covers little of the picture, tiles that come out small in a video frame, steps that send something without words. Each one names its lines or parts. Move tiles until the list is empty, or as short as the diagram allows.

What to change for each finding:

| The report says | Try |
| --- | --- |
| Two lines cross | Swap the two parts at one end, or move one part to the other side of the row. |
| A line winds, or goes a long way round | Something stands in its way, or its ends share no row. Move the end part into the other's row or column, or move what is in the way. |
| Only a few lines run straight | Joined parts do not share rows. Go back to the table of ids and line them up. |
| The layout added rows | Neighbours are too close for their text. Put them three apart. If they are, the words beside the line between them are too long, in this step or another: shorten them first, and go to four apart only for that pair. If shorter words change nothing, a part's name is the cause: try `"labelBelow": true` on the parts beside the row the report names. |
| A step sends something without words | Give that sending a `label`, as section 3 says. In a project made before these rules, leave it and offer the words: see "After a change". |
| The floor covers little of the picture | The diagram is a strip. Fold it into two rows. |
| A tile is small in a frame | Too spread out. Close the empty rows and columns between parts, down to three apart, and bring parts that stand far out along one axis in. |

Then **look at the pictures** with the Read tool: `whole.png` first. While `whole.png` still shows that tiles have to move, change them and run again; once it reads well, look at every step. In a later round, look again at `whole.png` and at the steps your change could have touched. The report cannot see everything: it does not see text that lies on a line or close beside the wrong part, and it does not see what a step shows. `whole.png` draws every arrow the way its link is written; a step's picture shows arrows as that step left them, turned where a reply came back. `whole.png` has no words beside lines that carry something: look for those in the steps, where each line used in a step shows the last thing sent along it. A line used for a request and its answer in one step shows the answer's words. Look for:

- a label that the layout moved above or beside its part, so that it sits between two parts or on a line: first take away what is in its place below the part (a bent line, or a line's words, which may show only in another step: shorten them), or move the part. `"labelBelow": true` on that element keeps a name from going above its part, but does nothing for one pushed sideways, and the place it frees may be taken by a neighbour's name: look again after using it, and take it out again if the picture is no better. A name that sits above or beside its part in free space, clear of lines and other names, is fine as it is;
- words beside a line that lie on another line, or run into another line's words: shorten them or move a part;
- words that do not say what this step's text says travels, or an answer that shows its request's words;
- a label or a line's words that is hard to tell apart from its neighbour, or far from its part;
- a line that passes close behind an element it has nothing to do with;
- a group whose title sits on a line or whose area swallows a part that is not a member;
- a step whose picture does not show what its text says: a part that should be there and is not, or a send along the wrong line;
- a step that looks the same as the one before it: give it `focus`, or tell it in the step before;
- a part or a line that is there before the step that tells of it;
- the key, when the scene has one: it is whole in the lower left corner of every picture and stays there while the view moves. The view makes room for it, so a step with a part near that corner is drawn a little smaller and to the right; that is expected, and no reason to move a part. A key that lies on a part or a name all the same is a fault to report, not one to place around;
- two parts that the story joins standing far apart with the rest between them.

Change the scene and run the check again. Count the rounds: one round is one run with pictures that you looked at, of the project or of a copy. Copies made to compare placements side by side, looked at together, are one round. A run with `--no-pictures` is not a round.

**When to stop.** Stop when "Wrong in the scene" is empty, no text is covered, and the pictures read well. The report's last line says "not clean" as long as anything is under "Worth a look"; that alone does not stop a handover. A finding under "Worth a look" may stay if you have tried to remove it and the alternatives are worse: it becomes a bullet under "Good to know" at the handover. After five rounds, stop anyway; what is left goes there too. If your last round made the picture worse than an earlier one, put the scene back to the best state you saw, run the check once more to be sure of it, and hand that over. Delete a copy and its own folder in `check/` when you are done with it, and nothing else there. Never hand over a scene with something under "Wrong in the scene".

Do not change the check, the layout or anything else in the framework (`node_modules/isometric-flow-studio/`) to make a report clean.

## 5. The handover

First build the page: run `npx ifs page <name>` once the check is good. It writes `projects/<name>/site/<name>.html`, one file that holds the diagram and everything it needs, and prints the file's `file://` address. Do this yourself; do not ask the person to run a command. The page is a file, so nothing has to be running for it to open: do not start a server, and never give a `localhost` address.

The command writes no page for a scene with something wrong in it: it prints what is wrong and stops. If that happens, go back to section 4, fix the scene, and build again.

Then send this, and only this:

```
**Your diagram is ready**

**[Open <name>](<the file:// address the command printed>)**

`projects/<name>/site/<name>.html`

One file: open it in any browser, or send it to anyone.

Guided plays it step by step. Explore shows the whole diagram.

<n> parts · <n> steps · check passed

**Good to know**
- <at most three bullets>

**Next**
- **Change it:** tell me what, in words.
- **Make a video:** say "video".
```

- **The link** is a Markdown link, so that it opens with a click, with the `file://` address exactly as the command printed it. The path under it is for finding the file to send or to move.
- **The line of numbers** ends in "check passed" when no text is covered, nothing is left under "Worth a look", and the pictures show nothing that the person, looking at the diagram, would call a fault. What this skill calls expected is not a fault and does not count: an arrow turned by a reply, a name above or beside its part in free space, two bends in the line of a part with more than four joins, a group's area with empty floor in it. Otherwise it ends in "1 thing to look at" (or the number), and each such thing is a bullet under Good to know, in plain words: "The line from the account service to the email provider has two bends." Count one for each finding as the report lists it under "Worth a look", except that small tiles in a square and in a tall video are one thing, and one for each fault you saw in the pictures and left. Use the same rule for "Updated".
- **Good to know** holds at most three bullets, and only what changes what the person sees: what the check could not clear, what was left out of the story, a part of a source that is not drawn. Leave the heading out when there is nothing. Not here: rounds of checking, replaced kinds, bends that are expected, what changed from the plan, and anything the plan already said under Assumed or Not drawn. When there is more to tell than three bullets hold, as there can be for an existing diagram, keep the three that most change what the person sees and end the last one with "More under details."

If the person cannot open an address on this machine, as in a session that runs in the cloud, a `file://` link leads nowhere for them. Send the same message without the link, keep the path, show them the pictures in `projects/<name>/check/` in the conversation (`whole.png`, then the steps in order) and say in one line that the page is the file at that path, which they can download and open.

**After a change** asked in words ("put the cache to the left of the database", "split step 4"), change the scene, run the check, look at `whole.png` and at the steps your change could have touched (every step when tiles moved; the steps a part is in when its name changed; `whole.png` and that step when a step's title or text changed, which the picture's heading shows), build the page again with `npx ifs page <name>` (the file holds the scene as it was when it was built, so an old file shows the old diagram), and send:

```
**Updated**: <what is different now, in one line>.

**[Open <name>](<the file:// address the command printed>)** · check passed
```

with "1 thing to look at" and one line saying what, when the check left something.

Change what was asked and no more. When the change leaves other words out of step with it (a part renamed "Link store" while a step's title and text still say "database"), or makes two of them say the same thing (a step's new title that repeats the first sentence of its text), do not rewrite them unasked: add one line under the link that names them and offers to bring them in line. This is about words the person reads: labels, titles, text, key points. A step's short `name` counts only when it now says the opposite, and an id never does.

When the project was made before lines had words, the check lists its steps under "Worth a look". Do not write the words unasked, except for a line your change adds, and do not count them as things to look at: add one line under the link, `The lines in <name> have no words beside them yet: say "add words" and I'll write them.`

When the project has videos, they are now old: they still show and say the earlier version. Add one more line under the link, `The video of <name> still shows the earlier version: say "video" to render it again.`, and ask nothing: a question dialog here could hide the message, and you do not render again unasked.

### Details, when asked

When the person asks for details, at any point, give what the fixed messages leave out, as short lists under these headings, leaving out any that are empty: **Parts** (label, kind, what it does), **Steps**, **Replaced** (every part for which no kind fits and what stands in), **Left out**, **Assumed**, **Checking** (rounds, and what changed in each), **Still worth a look** (and why it stays), **Changed from the plan**. For an existing diagram also **Not drawn from the source** and where the arrangement differs.

## 6. The output

**The website** is the file you handed over, `projects/<name>/site/<name>.html`, and every project has it. It is the thing to share: there is nothing more to make and nothing to ask.

Make a video when the person asks for one ("video", or in their first message). The handover already says that they can, so do not ask again when they say the diagram is good.

**A video** is the same scene, played by itself while a voice reads the intro and each step's text, with the words shown as captions. Before you render:

1. Ask which sizes, unless they said. Ask with Claude Code's question tool (`AskUserQuestion`), so that the person picks from a list and types nothing. One call, two questions:

   - header `Sizes`, question "Which sizes should the video of <name> be made in?", `multiSelect: true`, options: **Wide 16x9** ("For a screen or a talk", first, marked "(Recommended)"), **Square 1x1** ("For a feed or a post"), **Tall 9x16** ("For a phone").
   - header `Theme`, question "Which theme should the video use?", one choice, options: **Playroom** ("Light and colourful; the usual one", first, marked "(Recommended)"), **Night Shift** ("Dark"), **Drafting** ("Like a technical drawing"). The flags are `--theme=night-shift` and `--theme=drafting`; Playroom needs none.

   Write nothing before the call: the questions stand by themselves. The voice is Heart and the style solid unless the person asked for others (`--voice=`, `--style=hollow`); the dialog's "Other" lets them say so. Only when the tool is not there, ask in text:

   ```
   **Video of <name>**

   Which sizes?
   - **16x9**: wide, for a screen or a talk
   - **1x1**: square
   - **9x16**: tall, for a phone

   Reply with the sizes, or **all**. It uses the Heart voice and the Playroom theme unless you say otherwise.
   ```

2. The scene must have nothing under "Wrong in the scene". If you did not run the check in this session, run `npx ifs check <name> --no-pictures`.
3. Look at the check's lines about the video frames for the sizes asked ("Tall 9:16  a tile 87 px wide"). If "Worth a look" says the tiles come out small in one of them, say so in one line before rendering. Render anyway unless the person stops you.
4. Read the intro and the steps' text as a voice will say them. The voice says exactly what is written, and you do not change the text for it without asking, because the website shows the same words. Tell the person about anything that will sound wrong, and offer a wording: symbols and arrows ("→", "/", "&"), abbreviations it will spell or mangle ("e.g.", "req", "svc"), numbers with units written short ("5s"), text in brackets, a step with no text (it is silent and passes quickly), and no `intro` (the video starts on the first step with no opening words). Letters said one by one ("API", "CDN") are fine. A word that can be said two ways ("read", "live", "short-lived") may come out the other way: name it. Only the intro and each step's `text` are spoken. A step's `keyPoint` and the scene's `subtitle` are neither spoken nor shown in the video: if a key point carries something the text does not, that is not for this question; it becomes a bullet under Good to know in the video's message. A step's title is the heading of the video. It stands on one line and does not wrap: about 70 characters fit in a tall or square video and more in a wide one, and a longer title runs out of the frame on the right. Offer a shorter wording for such a title, as for what will sound wrong; a title under that length needs nothing. If there is nothing to tell, say nothing and go on without waiting; if there is, ask with the question tool whether to use your wordings or keep the text as it is, with the short list of them in the question itself. If they accept a wording, change the scene, run the check, build the page again so that it shows the same words, and go on: send no "Updated" message for it, and say in one bullet under Good to know in the video's message that the page has the new wording too. To let the person hear the voice before or after, point them at a recording in `projects/<name>/narration/`.

Then run one command. It records the narration first if there is none or if the text has changed. Recording takes about half a minute; the first time on a machine it also fetches the voice model, about 90 MB, once. Rendering takes about half a minute for each size of a two-minute video:

```
npx ifs video <name> 16x9 9x16
npx ifs video <name> all
npx ifs video <name> 16x9 9x16 --theme=night-shift --style=hollow
```

A video needs two things the page does not: ffmpeg on the machine, and the voice's package in this folder. The package is not part of the first install. The command installs it by itself the first time a video is made, which adds a few minutes and about 750 MB: tell the person so before you run the first video in a folder that has no `node_modules/kokoro-js`, and give the command ten minutes. ffmpeg it cannot install: when the command stops and says ffmpeg is missing, pass on what it says, and do not install it yourself unless the person asks.

The command prints each file it made with its length, its megabytes and how long the rendering took, and then when the intro and each step are on, with a second at which each is at rest. The files are `projects/<name>/video/<name>-<size>.mp4`, or `<name>-<size>-night-shift.mp4` and the like when the theme or style is not the usual one: use the names the command printed.

**Look at what you made.** You cannot watch a video, but you can look at frames of it. Take them at the seconds the command printed as "at rest" (the seconds in `projects/<name>/narration.json` are each sentence's length, not when it starts, so do not work the times out from them). From one size, the tall one if you made it and otherwise the first, take the intro and every step. From each other size take three: the intro, the step with the longest title, and the last step. Read them like the check's pictures:

```
mkdir -p projects/<name>/video/frames
ffmpeg -y -loglevel error -ss <seconds> -i <the file the command printed> -frames:v 1 projects/<name>/video/frames/<size>-<seconds>.png
```

What a frame should show. Along the top edge is a bar in as many pieces as there are steps, filled as far as the video has got. At the top left is one rounded panel: in the intro "N STEPS" and the scene's title beside it, in a step "n/m" and the step's title. The diagram is as it stands at that moment; in the intro that is before step 1, which may be one part on an empty floor. When the scene has a key, it is whole in the lower left, above the caption's band, in every frame. At the bottom is a caption: the words being spoken, a piece of a sentence at a time, so it may stop in the middle of a phrase. Beside a line that is used in the step stand the words for what travels; at rest they are all there, and they are a little larger than on the page, so they may be set on two lines or stand on the line's other side. Between two sentences there is no caption for a moment: take a frame a second earlier or later before calling it missing. Expected, and not worth reporting: parts outside a step's `focus` are faint, a label may sit on another side of its part than in another size, the floor is larger than the diagram, and the key is there before the first dashed or dotted line is. Worth reporting: a heading or caption that runs out of its space, a part or label cut by the edge of the frame or nearly touching it, words beside a line that lie on a part, a name or another line, a key that is cut off or lies on a part, a name or the caption, a diagram that is small in its frame, and one that stands well to one side of it with a third of the frame empty. If something is wrong that the scene can fix (a title too long for the heading, a caption that runs out of its space), say what and offer the change. If it is wrong in a way the scene cannot fix, report it and do not edit anything in the framework.

**Then send this, and only this:**

```
**Your video is ready**

[<name>-16x9.mp4](projects/<name>/video/<name>-16x9.mp4) · 1:51 · 7.7 MB

**Good to know**
- <at most three bullets>

**Next**
- **Another size, theme or voice:** tell me which.
```

One line for each file, as a Markdown link to it, with its length and megabytes; with more than one file, make them a list (`- ` before each), so that they do not run together. **Good to know** is for what you saw wrong in the frames, what they were told would sound wrong and kept, a key point that the video does not say, that the page has a wording they accepted, and, for a tall or square video, that the parts are smaller than in the wide one; leave it out when empty. The voice's name and where the recordings are are details, given when asked. You commit nothing unless asked.

The page and the videos come from the one scene. Nothing is written twice.

**After a later change to the scene**, a video made before it is old: it still shows and says the earlier version. The "Updated" message says so in a line of its own (section 5). Ask nothing, and do not render again unasked.

If the command stops and says the recordings are the person's own, pass that on as it is. It will not record over them, and neither do you.

## What this skill does not do

- It does not build elements, add fields to the format or change the framework.
- It does not read diagram formats other than a picture and Mermaid (no draw.io, PlantUML or Visio files). Asked for one, say so and ask for a picture of it.
- It does not copy the look of a source diagram: its colours, icons and style are not carried over. Only what it says is.
- It does not choose the voice: every video is spoken by Kokoro, in the voice Heart unless the person names another of Kokoro's (`--voice=bf_emma`). It does not add music or titles to a video, or a logo of the person's own; every video carries a small "Isometric Flow Studio by TSMZ" line in a corner and a closing card of two and a half seconds, and `--no-mark` leaves both out when the person asks for a video without them. It does not cut or join videos, or upload anything. It does not write a separate script for speaking: the video says the scene's own text.
