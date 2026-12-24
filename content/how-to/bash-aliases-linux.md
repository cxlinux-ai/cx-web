---
title: "How to Create Aliases in Linux (Bash)"
description: "Create Bash aliases in Linux, make them permanent in ~/.bash_aliases, use functions when you need arguments, and fix aliases that fail with sudo or in scripts."
h1: "How to Create Aliases in Linux"
primary: "linux alias"
cluster: "Shell & automation"
cxPrompt: "make a shortcut for my update command"
related: "environment-variables-path-linux, bash-scripting-linux, linux-commands-cheat-sheet, cron-jobs-linux"
updated: 2026-12-24
---

An alias is a short name for a longer command. Create one with no spaces around the `=`:

```bash
alias ports='sudo ss -tulpn'
```

It works right away and disappears when you close the terminal. To keep it, add it to `~/.bash_aliases` and load the file:

```bash
echo "alias ports='sudo ss -tulpn'" >> ~/.bash_aliases
source ~/.bash_aliases
```

<!-- cx -->

## Make aliases permanent

On Ubuntu and Debian, the standard `~/.bashrc` reads `~/.bash_aliases` if that file exists. Check that yours does:

```bash
grep -n bash_aliases ~/.bashrc
```

If it prints a line, open `~/.bash_aliases`, add one alias per line, and save it:

```bash
nano ~/.bash_aliases
```

If nothing is printed, add the aliases at the end of `~/.bashrc` instead:

```bash
nano ~/.bashrc
```

New terminals pick up the change. In terminals that are already open, run `source` with the file you edited, such as `source ~/.bash_aliases`.

## Useful aliases to start with

```bash
alias ll='ls -alF'
alias ..='cd ..'
alias df='df -h'
alias myip='ip -brief address'
alias update='sudo apt update && sudo apt upgrade'
alias jerr='sudo journalctl -p err --since today'
alias cp='cp -i'
alias mv='mv -i'
```

Ubuntu already defines `ll`, `la` and `l` for you.

Think twice before you alias `rm` to `rm -i`. You get used to the question, and the next server you log in to doesn't ask it.

## See, skip and remove aliases

| Task | Command |
|---|---|
| List all aliases | `alias` |
| Show one | `alias ll` |
| Find out what a name really runs | `type ll` |
| Run the original command once | `\ls` or `command ls` |
| Remove one from this session | `unalias ports` |

To remove an alias for good, delete its line from the file too.

## Use a function when you need arguments

An alias only replaces the first word, and whatever you type after it goes at the end. If the argument belongs in the middle, write a function in the same file:

```bash
mkcd() {
  mkdir -p -- "$1" && cd -- "$1"
}
```

`mkcd projects/new` creates the directory and enters it. Another example makes a dated copy of a file before you edit it:

```bash
bak() {
  cp -a -- "$1" "$1.$(date +%F-%H%M%S).bak"
}
```

Once a function grows past a few lines, turn it into a [script](/how-to/bash-scripting-linux).

## Make an alias available to every user

Put it in `/etc/bash.bashrc`, which interactive Bash shells read for all users:

```bash
sudoedit /etc/bash.bashrc
```

Keep this list short. Changing how standard commands behave for everybody causes confusion.

## Common problems

**The alias doesn't work with sudo.** Bash only expands the first word of a command, and that word is `sudo`. Add this line, where the space before the closing quote tells Bash to check the next word as well:

```bash
alias sudo='sudo '
```

**The alias doesn't work in a script or a cron job.** Scripts don't load aliases. Write out the full command there.

**"command not found" with a space around the `=`.** Write `alias name='command'` without spaces.

**A variable in the alias has an old value.** Double quotes fill in variables when you define the alias. Use single quotes so they're read each time it runs.

**The alias is gone after a new SSH login.** Login shells read `~/.profile`, which loads `~/.bashrc` on Ubuntu and Debian. If you have a `~/.bash_profile`, Bash reads that instead. Add `. ~/.bashrc` to it.

## Frequently asked questions

### Where are aliases stored in Linux?

Personal ones are usually in `~/.bash_aliases` or `~/.bashrc`, and system-wide ones are in `/etc/bash.bashrc`. An alias that you type at the prompt is only kept in memory.

### Do aliases work in Zsh?

Yes, with the same syntax. Put them in `~/.zshrc`, because Zsh doesn't read `~/.bash_aliases`.

### Can an alias run several commands?

Yes. Join them with `&&` so that the next one runs only if the previous one worked: `alias update='sudo apt update && sudo apt upgrade'`.
