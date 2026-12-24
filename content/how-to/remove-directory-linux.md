---
title: "How to Remove a Directory in Linux (rmdir and rm -r)"
description: "Remove a directory in Linux with rmdir or rm -r, delete only its contents, avoid rm -rf mistakes, and fix Directory not empty and Permission denied errors."
h1: "How to Remove a Directory in Linux"
primary: "remove directory in linux"
cluster: "Files & directories"
cxPrompt: "delete the old-logs folder"
related: "delete-file-linux, find-files-linux, linux-backups, linux-commands-cheat-sheet, create-directory-linux"
updated: 2026-12-23
---

Look inside the directory first, including hidden files:

```bash
ls -A old-logs
```

If it lists nothing, remove it with `rmdir`, which refuses to delete a directory that still has contents:

```bash
rmdir old-logs
```

If it lists files you also want gone, remove the directory and everything in it with `rm -r`:

```bash
rm -r old-logs
```

There is no trash or undo on the command line.

<!-- cx -->

## rmdir or rm -r?

| You want to | Command |
|---|---|
| Remove an empty directory | `rmdir old-logs` |
| Remove a directory and its contents | `rm -r old-logs` |
| Confirm every file first | `rm -ri old-logs` |
| Confirm once before a recursive delete | `rm -rI old-logs` |
| Remove a path of empty directories | `rmdir -p a/b/c` |
| Show each item as it's removed | `rm -rv old-logs` |

`rmdir` is the safe choice: it refuses to remove anything that still has files in it. `rmdir -p a/b/c` removes `c`, then `b`, then `a`, stopping at the first one that isn't empty.

## Check before you delete

See what's inside and how big it is:

```bash
ls -la old-logs
du -sh old-logs
```

Use an absolute path when you're working as root, so a wrong current directory can't point the command somewhere else:

```bash
pwd
ls -la /var/log/myapp/old-logs
```

Only when that listing is what you expect, remove it:

```bash
sudo rm -r /var/log/myapp/old-logs
```

## Using rm -rf carefully

`-f` (force) stops `rm` from asking about write-protected files and hides errors for paths that don't exist. Combined with `-r` it deletes without a single prompt, which is why it's the command behind most "I deleted the wrong folder" stories.

- Never put a variable in the path unchecked: if `$DIR` is empty, `rm -rf "$DIR/"*` becomes `rm -rf /*`. In scripts, use `"${DIR:?}"`, which stops the script when `DIR` is unset or empty.
- Watch for stray spaces: `rm -r /srv/app /old` deletes two directories, `/srv/app` and `/old`, when you meant `/srv/app/old`.
- GNU `rm` on Ubuntu and Debian refuses `rm -rf /` by default (`--preserve-root`), but that doesn't protect `/*`, `/etc` or your home directory.
- Prefer `rm -r` without `-f` when you can. The prompts it shows are useful warnings.

## Delete the contents but keep the directory

`rm -r old-logs/*` misses hidden files (names starting with `.`). `find` catches everything. List what would go first:

```bash
find old-logs -mindepth 1
```

Then delete it:

```bash
find old-logs -mindepth 1 -delete
```

`-mindepth 1` keeps `old-logs` itself.

To remove empty directories under a path, preview them with `-mindepth 1` so the starting directory is never included:

```bash
find /srv/data -mindepth 1 -type d -empty
```

```bash
find /srv/data -mindepth 1 -type d -empty -delete
```

`-delete` works from the deepest level up, so a parent that becomes empty once its empty children are gone is removed too. Expect it to remove more than the preview listed.

## Common errors

**"rmdir: failed to remove 'old-logs': Directory not empty".** It still has files, possibly hidden ones (`ls -A old-logs`). Use `rm -r old-logs` if you mean to delete them.

**"rm: cannot remove 'old-logs': Permission denied".** Deleting needs write permission on the parent directory, not just on the folder. Use `sudo` for system paths, or check ownership with `ls -ld`.

**"rmdir: failed to remove 'data': Device or resource busy".** A drive is mounted there. Check with `findmnt data` and unmount it first (see [mounting drives](/how-to/mount-drive-linux)); never `rm -r` a mount point, because that deletes the files on the mounted drive.

**"rm: cannot remove 'old-logs': Is a directory".** Plain `rm` only deletes files. Add `-r`.

## Frequently asked questions

### Can I undo rm -r?

No. Files removed with `rm` don't go to a trash folder. Restore from a backup; see [Linux backups](/how-to/linux-backups). For a safety net on interactive shells, `sudo apt install trash-cli` gives you `trash-put`, which moves items to a trash folder instead.

### What is the difference between rm -r and rm -R?

None. Both mean recursive, and `--recursive` is the long form.

### How do I delete a directory with spaces in its name?

Quote it: `rm -r "old logs"`. Tab completion adds the escaping for you.

### Why does rm -r ask "remove write-protected regular file"?

Some files inside are read-only. Answer `y` for each, or check what they are before deciding to use `-f`.
