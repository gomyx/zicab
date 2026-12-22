# zicab

Log rotation tool: zicab rotates, compresses and prunes log files for programs that cannot do it themselves.

## Motivation

The system rotator is configured globally and needs root, which is awkward for a service running under a user account or inside a small container. Disks filled by an unrotated log are still one of the most common causes of an outage.

## Usage

```sh
zicab --size 50M --keep 7 /var/tmp/app/*.log
zicab --daily --compress zstd --config rotate.toml
```

It performs one pass and exits, so scheduling is left to cron or a timer.

## Two rotation methods

Renaming the file and asking the program to reopen it is clean and loses nothing, provided the program listens for a signal. `--signal HUP --pidfile app.pid` does this. Copying the contents and truncating the original works with any program but can lose lines written between the two steps. `--copytruncate` selects it, and the documentation inside `--help` says plainly that it is lossy.

## Append mode

Truncation only behaves if the writer opened the file for appending. Otherwise the program keeps writing at its old offset and the file becomes sparse, apparently as large as before. zicab checks the flags of open descriptors on Linux and warns about this case.

## Retention

- `--keep` limits the number of rotated files.
- `--max-age` removes anything older than the given duration.
- `--max-total` caps the combined size, deleting the oldest first.

All three can be combined, and whichever is hit first applies.

## Naming

Rotated files get a UTC timestamp suffix rather than a shifting number, so a file never changes name after it is created and backup tools do not copy the same data again each night.

## Crash safety

Compression writes to a temporary file and renames it once complete, and the uncompressed copy is deleted only afterwards. A lock file prevents two overlapping runs.

## Dry run

`--plan` prints every rename, compression and deletion without doing any of it. Run it after editing retention rules, since a wrong glob combined with a short age limit deletes things you meant to keep.

## Status

The exit code is 0 when all matching files were handled and 1 when any failed, with the reason on standard error.

## Configuration file

Several groups can be described in one TOML file, each with its own pattern, size, retention and signal. Command line flags override the file for that run only. A pattern that matches nothing is reported, because it usually means a path moved and the logs are now growing somewhere unwatched.

## Permissions

The new file is created with the mode and ownership of the old one. Running as root against a directory writable by another user is refused without `--allow-unsafe-dir`, since a planted symbolic link could redirect a privileged truncation to any file.

## Sparing quiet files

`--min-size` skips rotation for files that have barely received anything, which avoids a folder full of nearly empty archives from a daily schedule. Files already compressed are never compressed twice.

## Testing a policy

Point it at a scratch folder filled with generated files and compare the plan with what you expected. `--now` overrides the clock, so age limits can be exercised without waiting a week.
