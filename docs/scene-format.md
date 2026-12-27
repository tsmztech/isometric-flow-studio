# The scene format: a guide for writing a flow

This guide is for whoever writes a diagram: a person, or an LLM that has been given this file. A diagram is one data file, called a scene. You write the scene. The framework draws it and the viewer plays it. You never write drawing or viewer code.

The source of truth is the framework's `src/lib/scene/types.ts` (in a folder set up with the installer: `node_modules/isometric-flow-studio/src/lib/scene/types.ts`). If this guide and that file disagree, the type file is right.

## Where a scene lives

A project is a folder in `projects/` that holds one file you write (the commands put what they make from it beside it):

```
projects/<name>/scene.json
```

- `<name>` is the project's id and the name of its page's file. Use lower-case words joined by hyphens: `checkout-queue`.
- The file is plain JSON: double quotes, no comments, no trailing commas.
- There is nothing to register. A new folder is found by itself.

To see it, run `npx ifs check <name>` for its problems and a picture of every step, then `npx ifs page <name>`, which writes `projects/<name>/site/<name>.html`: one file that opens in any browser from disk. Build the page again after you change the scene.

A complete example is at the end of this guide.

## How a scene is checked

The page checks the scene every time it draws it. If anything is wrong, it lists the problems above the player in plain sentences, such as:

```
Element "shop" has the unknown kind "servise".
Step 3 uses "send" on "orders", which is an element. It needs a link.
```

A scene is finished when that list is empty and the picture looks right at every step. The check is the framework's function `validateScene`. It reports unknown fields, so a misspelt field name is caught and not ignored.

## What you decide, and what you do not

You decide:

- what is in the diagram, and on which tile each element stands;
- what is joined to what;
- what belongs together;
- what happens in each step, and the words that explain it.

The framework decides, and the format has no fields for:

- where lines run and where labels sit;
- what is drawn in front of what;
- colours, which come from the theme the viewer picks;
- how long anything takes.

## The smallest scene

```json
{
  "title": "A request",
  "elements": [
    { "id": "app", "kind": "browser", "at": [0, 0], "label": "App" },
    { "id": "api", "kind": "service", "at": [3, 0], "label": "API" }
  ],
  "links": [{ "id": "call", "from": "app", "to": "api" }],
  "steps": [{ "title": "The app calls the API", "beats": [{ "send": "call" }] }]
}
```

Only `elements` is required. A scene without `steps` is a still diagram.

## The grid

The floor is a grid of square tiles, seen from above and to one side. Each element stands on one tile, given as `"at": [x, y]` in whole numbers. Either number may be negative (`[3, -3]` is a side part on the far side of a row at `y` 0); only where the tiles stand to each other matters.

- `x` grows towards the lower right of the screen.
- `y` grows towards the lower left of the screen.
- `[0, 0]` is the corner furthest from the viewer, at the top of the picture.

How to place things:

- **Leave two empty tiles between neighbours.** Put elements 3 apart: `[0, 0]`, `[3, 0]`, `[6, 0]`. Labels and line labels need that room. If a scene is still crowded, the layout adds rows of empty tiles by itself.
- **Run the main path along one axis**, usually `x`, so that it reads from upper left to lower right. Put side trips on the other axis.
- **Give joined elements the same `x` or the same `y`** where you can. Lines run along the two grid directions, so two elements that share a row are joined by a straight line, and two that do not are joined by a line with a bend.
- **Two elements never share a tile.**
- **Keep a group's members together.** A group's area is the rectangle around its members' tiles. An element that stands inside that rectangle without being a member is reported as a problem.

## The scene

| Field | Type | Meaning |
| --- | --- | --- |
| `title` | text | The name of the flow. The viewer shows it as the page heading. |
| `subtitle` | text | A quieter line under the title. |
| `intro` | text | What the flow is about, read before the first step. A few sentences. A blank line (`\n\n`) starts a new paragraph. |
| `showTitle` | true or false | `true` also writes the title inside the diagram. Leave it out for a flow shown in the viewer, which has its own heading. |
| `elements` | list | Required. The things that stand on the grid. |
| `links` | list | The lines between elements. |
| `groups` | list | Areas that hold several elements. |
| `notes` | list | Short callouts that point to an element. |
| `legend` | `true` or object | A key to the colours and line styles in use. |
| `steps` | list | What changes, in order. |

## Elements

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | text | Required. A short name, unique in the scene: `orders`, `db`. Links, groups and steps refer to the element by it. |
| `kind` | text | Required. Which element to draw. One of the kinds listed below. |
| `at` | `[x, y]` | Required. The tile it stands on. |
| `label` | text | The name written beside the element. Two or three words at most; a long label is wrapped. |
| `sublabel` | text | A second, quieter line under the label: a technology, a size or a role. |
| `description` | text | What the element is and does, in one line of plain words. It is not drawn in the diagram. A viewer reads it when they pick the element. Write one for every element. |
| `hidden` | true or false | `true` means the element is not there until a step shows it. See "Revealing a flow step by step". |
| `labelBelow` | true or false | `true` keeps the label below the element. Left out, the layout may move it beside or above the element when the place below is taken. |
| `tone` | text | A colour family, when the kind's own is not wanted: `compute`, `data`, `network`, `messaging`, `people`, `cloud`, `logic`, `security` or `neutral`. Rarely needed. |
| `size` | text | `small`, `standard` or `large`, to show importance or capacity. Left out, standard. |
| `glyph` | text | A small symbol on the element's face that marks a variant: `star` (the primary one), `eye` (read-only), `pen` (takes writes), `bolt` (fast), or any one or two characters. |
| `badge` | text or number | A mark above the element: `tick`, `cross`, `warning` or `lock`, or a number shown as a count. |
| `step` | number or text | A number printed at the element's foot. It is a label only and has nothing to do with the `steps` list. |
| `state` | text | How the element looks before any step: `normal`, `highlighted`, `dimmed` or `failed`. In a flow with steps, leave it out and use the effects. |
| `renderStyle` | text | `solid` or `hollow`, to draw this one element in another style than the rest. Rarely needed. |

### Element kinds

Use the kind that matches what the thing is. When nothing fits, use `block`, a plain block, and let the label say what it is. A kind that is not in this list is an error.

**People and their devices** (colour family `people`)

| Kind | What it stands for |
| --- | --- |
| `browser` | A web application in a browser window. |
| `mobile-phone` | A mobile app or a phone user. |
| `laptop` | A personal computer. |
| `person` | One user or customer. |
| `people-group` | A group of users, a team or an audience. |
| `operator` | Someone who runs the system: an administrator, developer or support agent. |
| `bot` | An automated actor: a script, crawler or software agent. |
| `attacker` | A malicious actor, for security and failure stories. |
| `iot-device` | A sensor or smart device out in the field. |
| `payment-terminal` | A card reader, cash machine or self-service point. |

**Networking, and things that travel** (colour family `network`)

| Kind | What it stands for |
| --- | --- |
| `load-balancer` | Spreads incoming requests across several servers. |
| `api-gateway` | The single front door that routes and checks API calls. |
| `cdn` | Edge locations that serve cached content close to users. |
| `dns` | Turns a name into an address. |
| `packet` | A request or a piece of data on its way. |
| `router` | Moves traffic between networks. |
| `reverse-proxy` | Sits in front of servers to forward, cache or secure connections. |
| `rate-limiter` | Limits how many requests a caller may make. |
| `vpn-tunnel` | A private encrypted link between two networks. |
| `reply` | The answer on its way back. |
| `error-packet` | A request that was rejected or lost. |
| `location-pin` | A region or a place on the map. |

**Compute** (colour family `compute`)

| Kind | What it stands for |
| --- | --- |
| `server` | A machine or virtual machine that runs software. |
| `service` | One application service or microservice, shown as a compact block. |
| `worker` | A background processor that takes jobs from a queue. |
| `function` | A short-lived serverless function that runs on demand. |
| `container` | A packaged, isolated copy of an application (a container or pod). |
| `scheduler` | A timer that starts jobs on a schedule. |
| `server-rack` | A cabinet of servers: a larger or on-premises installation. |
| `ai-model` | A model that answers, predicts or generates. |
| `ai-agent` | A model that plans and uses tools to finish a task. |
| `analytics-engine` | Runs large queries or calculations over stored data. |

**Data** (colour family `data`)

| Kind | What it stands for |
| --- | --- |
| `database` | A general or relational database. |
| `cache` | A fast in-memory store that holds recent results. |
| `object-storage` | A bucket for files and large objects such as images and backups. |
| `document-store` | A NoSQL store holding flexible records or key-value pairs. |
| `money` | A stack of coins: payment, cost or revenue. |
| `search-index` | An index built for text search and fast lookup. |
| `data-warehouse` | A large store organised for analysis and reporting. |
| `file-storage` | A shared disk or file system. |
| `vector-store` | A store that finds items by similarity, used alongside AI models. |
| `credit-card` | A card payment or a stored payment method. |
| `chart` | A report, a metric or a trend. |
| `folder` | A collection of files. |

**Messaging** (colour family `messaging`)

| Kind | What it stands for |
| --- | --- |
| `queue` | Holds messages in order until a worker takes them. |
| `topic` | Publishes each event to every subscriber (publish and subscribe). |
| `message` | An envelope: an email or any message at rest. |
| `event-stream` | An ordered log of events that can be replayed. |
| `webhook` | A call one system makes to another when something happens. |
| `workflow-engine` | Coordinates a multi-step process across services. |
| `data-pipeline` | Moves and reshapes data from one store to another. |
| `notification-service` | Sends push, email or text messages to users. |
| `event-pulse` | A signal that fans out to everyone listening. |
| `chat` | A chat message, a comment or a conversation. |

**Outside services** (colour family `cloud`)

| Kind | What it stands for |
| --- | --- |
| `cloud` | The internet, or a cloud provider. |
| `external-service` | A third-party system reached through its API. |
| `saas-app` | A hosted application the organisation subscribes to. |
| `payment-provider` | A third party that takes card and bank payments. |
| `identity-provider` | A third party that confirms who a user is. |

**Security** (colour family `security`)

| Kind | What it stands for |
| --- | --- |
| `auth-service` | Checks who a caller is and what they may do. |
| `lock` | Something encrypted, private or protected. |
| `firewall` | A wall that lets permitted traffic through and blocks the rest. |
| `key` | A credential or encryption key. |
| `shield` | Protection in general: a defended or verified part. |
| `secrets-vault` | A safe for passwords, keys and certificates. |
| `certificate` | Proof of identity for a server or a user. |
| `token` | A credential carried along with a request. |
| `warning` | A risk or something to be careful about. |

**Flow steps** (colour family `logic`)

| Kind | What it stands for |
| --- | --- |
| `decision` | A question that sends the flow one way or another. |
| `process` | One step or action in a flow. |
| `terminator` | Where a flow starts or ends. |
| `input-output` | Data entering or leaving the flow. |
| `subprocess` | A step that expands into its own flow. |
| `manual-step` | A step that a person carries out. |
| `split` | One path becomes several that run side by side. |
| `merge` | Several paths join into one. |
| `wait` | The flow pauses for a time or for an event. |

**Places, objects and operations** (colour family `neutral`)

| Kind | What it stands for |
| --- | --- |
| `office-building` | A company or organisation. |
| `document` | A file, form, report or record. |
| `clock` | Time, a deadline, a delay or a schedule. |
| `block` | A plain labelled block: the fallback for any part not in this catalogue. |
| `dashboard` | Screens showing the system's health and metrics. |
| `log-store` | The collected record of what each part did. |
| `alert` | An alarm raised when something goes wrong. |
| `config-store` | Central settings and feature switches. |
| `service-registry` | Where services look up each other's addresses. |
| `coordinator` | Keeps a cluster in agreement, for example on which node leads. |
| `data-centre` | A building full of servers: on-premises or a provider's site. |
| `store` | A shop or merchant. |
| `bank` | A bank or financial institution. |
| `warehouse` | Stock, fulfilment or logistics. |
| `home` | A household or home network. |
| `globe` | The world, or a service that runs worldwide. |
| `gear` | Settings, or work being processed. |
| `shopping-cart` | An order or a purchase in progress. |
| `parcel` | A physical product or a delivery. |
| `media` | A photo, video or audio file. |
| `search` | Searching, inspecting or investigating. |

## Links

A link is a line from one element to another. It is written once, in `links`. A step that sends something along it names it by its `id`.

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | text | A name unique in the scene. Needed whenever a step refers to the link, so give every link one. |
| `from` | id, or list of ids | Required. Where the line starts. |
| `to` | id, or list of ids | Required. Where the line ends. |
| `line` | text | `solid` (left out): a direct call. `dashed`: a message sent without waiting for an answer. `dotted`: an optional, planned or fallback path. `heavy`: a high-volume flow. `broken`: a failed or blocked path. |
| `label` | text | One to three words beside the line, saying what flows along it: `HTTPS`, `order placed`. On a line that steps send things along, it is there only while something travels: see "Words beside a line". |
| `ends` | text | `arrow` (left out): a dot at the start and an arrowhead at the end. `two-way`: an arrowhead at each end. `plain`: neither, for two things that are related with no direction. |
| `arrow` | true or false | `false` draws the line with no arrowhead and keeps its start dot. |
| `step` | number or text | A number printed beside the line. A label only. |
| `hidden` | true or false | `true` hides the link until a step shows it. Rarely needed: a link is not drawn while an element at either end is hidden. |

An arrow follows what travels, wherever the diagram is shown: on a project's page, in its video, in the check's pictures and in the explorer. A line is drawn as written, with its dot at `from` and its arrowhead at `to`. When a step sends something back along it, such as a `reply`, the arrowhead and the dot change ends, and stay that way until something is sent forwards again. Nothing is written for this: write `from` and `to` the way the first thing travels, and leave `ends` out. A line with `two-way`, `plain` or `"arrow": false` does not turn, and neither does a line that splits or joins.

One line can split or join. A list on one side makes one line from one element to several, or from several into one:

```json
{ "id": "fanout", "from": "topic", "to": ["email", "search", "billing"] }
```

Only one side may be a list.

A request and its answer use the same link. Do not add a second link for the way back: send a `reply` along the first one, with a `label` of its own.

## Groups

A group marks elements that belong together.

| Field | Type | Meaning |
| --- | --- | --- |
| `id` | text | A name unique in the scene. Needed for a step to show, hide or frame the group. |
| `members` | list of ids | Required. The elements it holds. |
| `title` | text | A few words, written at the group's edge. |
| `kind` | text | `zone` (left out): a tinted area of floor. `boundary`: a dashed outline. `platform`: a low raised slab that makes its members read as one unit. `lane`: a band right across the floor. |
| `tone` | text | The colour family of the tint or outline. |
| `along` | `x` or `y` | For a lane: the axis it runs along. Left out, the one its members are spread along. |
| `hidden` | true or false | `true` hides the group until a step shows it. |

A group whose members all belong to another group is drawn inside it.

Ids are shared: an element, a link and a group may not have the same id.

## Notes and legend

A note is a short callout with a pointer to an element. It is there whenever its element is.

```json
"notes": [{ "on": "db", "text": "Backed up every hour" }]
```

`"legend": true` adds a key that is worked out from the scene: the colour families in use, and the line styles when there is more than one. To choose the entries and their words yourself:

```json
"legend": {
  "tones": { "compute": "Our services", "cloud": "Other companies" },
  "lines": { "dashed": "Sent without waiting" }
}
```

An empty `"tones": {}` leaves the colours out, for a key of the line styles alone. The key is drawn in the lower left corner of the view and keeps that corner and its size while the view moves, so it is whole in every step. A view that has closed in makes room for it: when the key would lie on a part or a name, the view widens towards that corner until it does not.

## Steps

A step is one thing the viewer is shown and told. The viewer plays one step each time Next is pressed, and rests on its finished picture.

| Field | Type | Meaning |
| --- | --- | --- |
| `name` | text | One word, two at most, and no more than 14 letters. It names the step in the list of all steps: `Buy`, `Outage`, `Still open`. |
| `title` | text | A few words saying what the step shows: `The order is saved`. |
| `text` | text | The explanation read while the step plays. Two short paragraphs at most, in plain words. A blank line (`\n\n`) starts a new paragraph. |
| `keyPoint` | text | The one thing to remember from the step, in a sentence. The viewer sets it apart from the explanation. Give one only to the steps that carry a lesson. |
| `beats` | list | Required. What happens, in order. |
| `hold` | number | Seconds the finished picture rests before the next step when the flow is played through. Leave it out for the usual pause. |

### Beats and effects

A step is a list of beats. **Everything named in one beat happens at the same moment. Beats play one after another.** So `[{ "send": "a" }, { "send": "b" }]` sends along `a` and then along `b`, and `[{ "send": ["a", "b"] }]` sends along both at once.

A beat is an object whose fields are effects. Where the table says "ids", the value is one id or a list of ids.

| Effect | Value | May name | What it does | How long it lasts |
| --- | --- | --- | --- | --- |
| `show` | ids | elements, links, groups | They appear. An element fades in, then its lines draw themselves. | Until hidden |
| `hide` | ids | elements, links, groups | They disappear. | Until shown |
| `highlight` | ids | elements | They rise a little and are ringed. Not used in a flow that reveals itself: see below. | Until the step ends |
| `focus` | ids | elements, links | They stay lit and everything else is dimmed. Whatever else the same step names stays lit too. | Until the step ends |
| `pulse` | ids | elements | They hop once. Not used in a flow that reveals itself: see below. | Plays once |
| `send` | link ids, or a sending | links | Something travels along the line. | Plays once |
| `fail` | ids | elements | They turn to the failure colour, shake and get a cross. | Until restored |
| `restore` | ids | elements | Failed elements work again. | |
| `move` | `{ "id": [x, y] }` | elements | They move to another tile. Their lines follow. | Until moved again |
| `camera` | ids, or `"all"` | elements, groups | The view closes in on what is named. `"all"` shows everything again. On a project's page the view frames each step by itself: see below. | Until the next step on a project's page; elsewhere until the next `camera` |

There is no field for a duration. A packet takes longer on a longer line, and every scene moves at the same pace.

### What `send` can send

A link id, or a list of them, sends a packet from the link's start to its end:

```json
{ "send": "save" }
```

To send something else, or to send it the other way, give an object:

```json
{ "send": { "along": "save", "what": "reply" } }
```

| `what` | Meaning | Direction |
| --- | --- | --- |
| `packet` | A request or a piece of data. The default. | Start to end |
| `reply` | The answer on its way back. | End to start, by itself |
| `event` | A signal for whoever is listening. Use it on dashed lines. | Start to end |
| `token` | A credential carried with a request. | Start to end |
| `error` | A request that was rejected or lost. | Start to end |

`"back": true` sends anything from the link's end to its start: `{ "along": "charge", "what": "error", "back": true }` is an error coming back. `"back": false` makes a reply run forwards. `along` may be a list, and `send` may be a list of such objects.

#### Words beside a line

`label` on a sending says what travels, in one to three words, about ten letters or fewer:

```json
"beats": [
  { "send": { "along": "lookup", "label": "site name" } },
  { "send": { "along": "lookup", "what": "reply", "label": "IP address" } }
]
```

The words appear beside the line as the thing sets off. They stay until the step ends, or until something else is sent along the same line: here `IP address` takes the place of `site name`. An answer waits until the words before it have been there long enough to read. Name the thing that travels, `IP address`, not what happens, `returns the address`.

- A sending without a `label` shows the link's own `label`, if it has one. Use the link's `label` when the same thing travels every time.
- A link that no step sends anything along shows its `label` all the time.
- In Explore, on a project's page, these words are written only beside the lines of the element that is picked, and its panel lists what travels each way.
- A line keeps room for its longest words even while they are away, so nothing moves when they change. Long words can push elements apart.

All five are drawn the same way: a flat square that travels inside its line, in one colour on the way out and another on the way back. The word says what the thing is; it does not change the picture. Show that something went wrong with `fail` on the element.

Sending something back also turns the line's arrow to point back: see "Links".

These five words are only for `send`. The element kinds `packet`, `reply`, `event-pulse`, `token` and `error-packet` are different: they stand on a tile like any other element.

### The picture at any step

The picture at a step is worked out from the scene, not from what the viewer has watched. A viewer can jump to any step or go back. So:

- what a step shows, hides, fails, restores, moves or frames stays that way in every later step, until a later step changes it;
- what a step highlights or focuses is gone when the next step begins;
- going back to a step shows that step's finished picture, with everything the later steps added taken away again.

## Revealing a flow step by step

A flow opens on its starting element alone, and each step adds what it reaches. Nothing special is needed: it is `hidden` and `show`.

1. **Leave one element visible: the one the flow starts from.** Mark every other element with `"hidden": true`. The second element appears in the first beat of step 1.
2. **Do not mark links.** A link appears when both its ends are there, and draws itself from start to end.
3. **Mark groups hidden and give them an `id`.** A group's area is fitted around all its members, shown or not, so a group left visible would appear at full size around its first member. Show the group by id in the step where it means something, usually once most of its members are there.
4. **In a step, show first, then send.** The first beat shows the new element, the next beat sends something to it:

   ```json
   "beats": [{ "show": "db" }, { "send": "save" }]
   ```

5. **Leave the framing to the viewer.** On a project's page the view follows what is there. It opens on the starting element, and at the start of each step it moves to hold everything that is there and everything the step shows. Write no `camera` for that. Write one only to close in on part of the picture, as the step where something fails might: it lasts for that step, and the next step begins with everything in view again.
6. **Do not use `highlight` or `pulse`.** In a flow nothing rises, comes down or hops. What moves is a part appearing, a line drawing itself and something travelling along a line. A new part appearing is what draws the eye. `focus`, `fail` and `restore` are still used where the story needs them.

Three things to know about the view on a project's page:

- It frames the elements, their text, their lines and their groups, not the floor: empty floor around them is cut off.
- It never shows less than about five tiles across, so a single element is not blown up to fill the picture.
- `"camera": "all"` means everything that is there in that step.

## Writing the words

The viewer is someone learning the subject, reading on a screen beside the diagram.

- **`label`**: what the thing is called. Two or three words. `Payment queue`, not `The queue that holds payments`.
- **`description`**: one line that would still make sense on its own. Say what the thing does in this flow.
- **`name`**: one word where possible. A noun or a verb: `Save`, `Outage`.
- **`title`**: a short sentence without a full stop, saying what happens: `The shopper gets an answer`.
- **`text`**: say what the viewer sees, then why it matters. Plain words. Explain a term the first time it is used. No headings, lists or formatting: it is plain text.
- **`keyPoint`**: a sentence the viewer could repeat tomorrow. If a step has no such sentence, leave it out.
- **`intro`**: what the flow is about and what the viewer will come away with. Two short paragraphs.

A flow of five to ten steps is a good length. One step is one idea: if a step's text needs three paragraphs, it is two steps.

## A complete example

Four elements, three links, one group and four steps. It opens on the reader alone; the edge cache and the site's own machines appear when the request reaches them.

```json
{
  "title": "Why the second visit is faster",
  "subtitle": "One article, asked for twice",
  "intro": "A news site keeps copies of its pages close to its readers. This flow asks for the same article twice and shows what the copy saves.",
  "elements": [
    {
      "id": "reader",
      "kind": "browser",
      "at": [0, 0],
      "label": "Reader",
      "description": "Someone opening an article in their browser."
    },
    {
      "id": "edge",
      "kind": "cdn",
      "at": [3, 0],
      "label": "Edge cache",
      "hidden": true,
      "description": "A server near the reader that keeps copies of pages it has already fetched."
    },
    {
      "id": "web",
      "kind": "server",
      "at": [6, 0],
      "label": "Web server",
      "hidden": true,
      "description": "The site's own server, which builds a page from the stored article."
    },
    {
      "id": "articles",
      "kind": "database",
      "at": [9, 0],
      "label": "Articles",
      "hidden": true,
      "description": "Where the text of every article is stored."
    }
  ],
  "links": [
    { "id": "ask", "from": "reader", "to": "edge" },
    { "id": "fetch", "from": "edge", "to": "web" },
    { "id": "read", "from": "web", "to": "articles" }
  ],
  "groups": [
    {
      "id": "origin",
      "title": "The site's own machines",
      "members": ["web", "articles"],
      "hidden": true
    }
  ],
  "steps": [
    {
      "name": "Ask",
      "title": "The reader opens an article",
      "text": "The browser asks for the page. The request goes to the nearest edge cache, not to the site itself.",
      "beats": [{ "show": "edge" }, { "send": { "along": "ask", "label": "article?" } }]
    },
    {
      "name": "Miss",
      "title": "The cache has no copy yet",
      "text": "Nobody has asked this edge cache for the article before, so it has to fetch it.\n\nThe web server reads the article from the database and builds the page.",
      "beats": [
        { "show": ["web", "origin"] },
        { "send": { "along": "fetch", "label": "article?" } },
        { "show": "articles" },
        { "send": { "along": "read", "label": "find text" } },
        { "send": { "along": "read", "what": "reply", "label": "text" } }
      ]
    },
    {
      "name": "Keep",
      "title": "The cache keeps a copy",
      "text": "The page travels back through the edge cache, which keeps a copy before passing it on to the reader.",
      "keyPoint": "The first reader pays for the whole trip. The cache remembers the result.",
      "beats": [
        { "send": { "along": "fetch", "what": "reply", "label": "page" } },
        { "send": { "along": "ask", "what": "reply", "label": "page" } }
      ]
    },
    {
      "name": "Hit",
      "title": "The next reader gets the copy",
      "text": "The same article is asked for again. This time the edge cache answers by itself, and the site's own machines are not involved at all.",
      "keyPoint": "A cached page costs the site nothing and reaches the reader sooner.",
      "beats": [
        { "focus": ["reader", "edge", "ask"] },
        { "send": { "along": "ask", "label": "article?" } },
        { "send": { "along": "ask", "what": "reply", "label": "saved copy" } }
      ]
    }
  ]
}
```

What to notice:

- Only the reader is there before step 1. The edge cache appears in step 1's first beat, and the line to it draws itself.
- Nothing is highlighted and nothing hops.
- Steps 2 and 3 use the same links for the request and for the answer.
- Every sending has a `label`, and an answer's differs from its request's. The same line answers `page` in step 3 and `saved copy` in step 4.
- The group is shown in the same beat as its first member, because it has only two members and both arrive in that step.
- Step 4 dims everything but the reader, the cache and the line between them, to show that nothing else takes part.
- No step has a `camera`: four elements in a row fit the view as they are.

## Before you call it finished

- [ ] Every element has an `id`, a `kind` from the list, an `at` of two whole numbers, a `label` and a `description`.
- [ ] No two elements share a tile, and neighbours are 3 tiles apart where there is room.
- [ ] Every link has an `id`, and its `from` and `to` are ids of elements.
- [ ] Every id is used once: elements, links and groups share their names.
- [ ] Every id a step names exists, and each effect names the right kind of thing: `send` takes links, `fail` and `restore` take elements, `show` and `hide` take elements, links and groups.
- [ ] Everything a step sends has a `label` of one to three words, its own or the link's.
- [ ] Every step has a `name`, a `title`, a `text` and `beats`.
- [ ] In a reveal: only the starting element is there at the start, every other element is `hidden`, groups are `hidden` and have an `id`, and every hidden thing is shown by some step.
- [ ] In a reveal: no beat has `highlight` or `pulse`.
- [ ] The file is valid JSON.
- [ ] The check lists no problems, and you have looked at every step.

## What the format cannot say

Do not invent fields for these. An unknown field is reported as a problem.

- A duration, a delay or a speed. Only `hold`, on a step.
- A colour. Only a colour family, `tone`.
- Where a label, a line or a title goes.
- A new kind of element or a custom shape. Use `block` with a label.
- A line whose style changes from step to step. Its words can: give each sending a `label`.
- A note that appears part way through a flow. A note is there whenever its element is.
- Traffic that keeps moving while a step rests. A `send` plays once.
- Text with bold, links, lists or code in it.
