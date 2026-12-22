# ml-systems core lessons stop at Modify; building is an extension

The Designing ML Systems path is read by M.S. Business Analytics, MBA and AI Certificate students in BANA 7075, many of whom don't code, and by path readers outside the course, most of whom know some ML. BANA 7075's redesign took the progression **Understand → Run → Observe → Explain → Modify → Build** and required everything through Modify. We carry that line onto the path: a **core lesson** goes as far as Modify. It explains a part of the system, has the reader run it, observe and explain what it does, and change a configuration. Implementing or extending a component is a **build extension**, linked from the core lesson it extends. Core lessons assume only that the reader can run a cell or a command they're given, and they show every Git and command-line step they use; build extensions assume Python at the wrangling path's level and basic Git. The Leader lens is a closing section of every core lesson, not separate lessons, because the course's view is that leaders manage this work better once they have operated the system themselves. Decided in [Readers and boundaries of the Designing ML Systems path](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/204).

This differs from the ml path, where core lessons have readers write the code themselves.

## Considered Options

- **Builder-first core lessons, with the Leader lens as an add-on**: rejected because 7075's non-coding students would fail the core lessons the course assigns, and the course would need separate tracks, which the redesign ruled out.
- **Leader-first, mostly conceptual core lessons**: rejected because operating the system is the point of the course for every student, leaders included.
- **Separate leader lessons beside each stage**: rejected because they let a leader skip running and modifying the system.

## Consequences

- Most of 7075's old Build It material becomes build extensions rather than being cut.
- Readers who already build ML systems may find core lessons thin; their depth is in the build extensions.
- A core lesson's hands-on work must be runnable and changeable without writing code, so the reference system has to expose its choices as configuration.

**Amended by [ADR 0011](0011-reference-system-is-an-anchor.md) (#210):** Modify now happens in the lesson's own notebook, not necessarily in the reference system. The reference system should expose its choices as configuration where labs need it, not for every core lesson.

**Amended by [#276](https://github.com/bradleyboehmke/ds-ai-field-guide/issues/276):** a core lesson that teaches a concept before the reader has run anything may stop short of Modify. In stage 1, *What an ML System Is* and *Framing an ML Problem* give the reader light hands-on work with no setup (finding the system's parts in its repository, reading its framing from its README and config), and Modify starts in *Running the Reference System*. Keeping those two lessons setup-free lets a reader start the path without accounts, and lets the running lesson stand alone for a course's first week. Later stages are expected to reach Modify in every core lesson.
