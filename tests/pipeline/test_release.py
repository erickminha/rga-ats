import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import cloud_run_release as release


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.old = release.IMAGE + "@sha256:" + "1" * 64
        self.new = release.IMAGE + "@sha256:" + "2" * 64

    def test_split(self):
        with patch.object(release, "resource", return_value={"status": {"traffic": [
            {"percent": 90}, {"percent": 10}]}}), self.assertRaises(ValueError):
            release.serving()

    def revision(self, reported):
        return {"metadata": {"labels": {"serving.knative.dev/service": release.SERVICE}},
                "spec": {"containers": [{"name": release.APP, "image": release.IMAGE + ":latest"},
                                        {"name": "clamav"}]},
                "status": {"conditions": [{"type": "Ready", "status": "True"}],
                           "containerStatuses": [{"name": release.APP, "imageDigest": reported}]}}

    def test_digest_formats(self):
        for value in [self.old, self.old.split("@")[1]]:
            with patch.object(release, "resource", return_value=self.revision(value)):
                self.assertEqual(release.revision_image("old"), self.old)

    def test_digest_missing(self):
        with patch.object(release, "resource", return_value=self.revision("")), self.assertRaises(ValueError):
            release.revision_image("old")

    def run_promotion(self, traffic, *, same=False, fail_traffic=False, fail_tag=False):
        target = self.old if same else self.new
        tags = {"ativo": "stale", "rollback": "previous recovery"}
        def protect(ref, tag):
            if fail_tag and tag == "ativo" and ref == target:
                raise RuntimeError("tag write failed")
            tags[tag] = ref
        with patch.object(release, "revision_image", side_effect=[self.old, target, target]), \
             patch.object(release, "digest", side_effect=lambda ref: ref), \
             patch.object(release, "serving", side_effect=traffic), \
             patch.object(release, "cli", side_effect=RuntimeError if fail_traffic else None) as cli, \
             patch.object(release, "protect", side_effect=protect):
            if fail_traffic or fail_tag:
                with self.assertRaises(RuntimeError):
                    release.promote("old", "new", target)
            else:
                release.promote("old", "new", target)
            return tags, cli.call_count

    def test_stale_tag_and_success(self):
        self.assertEqual(self.run_promotion(["old", "old", "new"]),
                         ({"ativo": self.new, "rollback": self.old}, 1))

    def test_failed_traffic(self):
        tags, _ = self.run_promotion(["old", "old"], fail_traffic=True)
        self.assertEqual(tags, {"ativo": self.old, "rollback": "previous recovery"})

    def test_partial_tag_and_retry(self):
        tags, _ = self.run_promotion(["new", "new"], fail_tag=True)
        self.assertEqual(tags["rollback"], self.old)
        self.assertEqual(self.run_promotion(["new", "new"]),
                         ({"ativo": self.new, "rollback": self.old}, 0))

    def test_same_digest_preserves_rollback(self):
        tags, _ = self.run_promotion(["old", "old", "new"], same=True)
        self.assertEqual(tags["rollback"], "previous recovery")

    def test_failed_stage(self):
        with patch.object(release, "serving", return_value="old"), \
             patch.object(release, "revision_image", return_value=self.old), \
             patch.object(release, "digest", return_value=self.new), \
             patch.object(release, "protect") as protect, \
             patch.object(release, "cli", side_effect=RuntimeError), self.assertRaises(RuntimeError):
            try:
                release.stage(release.IMAGE, "a" * 40, "12345678-0000-0000-0000-123456789abc")
            finally:
                protect.assert_called_once_with(self.old, "ativo")

    def test_concurrent_stage_cannot_enter(self):
        uri = "gs://fixture/rga-ats-homolog/release.lock"
        with patch.dict(release.os.environ, {"RGA_RELEASE_LOCK": uri}), \
             patch.object(release, "cli", side_effect=RuntimeError) as cli, self.assertRaises(RuntimeError):
            with release.exclusive_release():
                self.fail("A busy lock admitted a second operator")
        args = cli.call_args.args
        self.assertEqual(args[:3], ("storage", "cp", "--if-generation-match=0"))
        self.assertEqual(args[-1], uri)

    def test_lock_release_is_generation_scoped(self):
        uri = "gs://fixture/rga-ats-homolog/release.lock"
        with patch.dict(release.os.environ, {"RGA_RELEASE_LOCK": uri}), \
             patch.object(release.uuid, "uuid4", return_value="owner"), \
             patch.object(release, "cli", side_effect=["", "42", "owner", ""]) as cli:
            with release.exclusive_release():
                pass
        cli.assert_called_with("storage", "rm", "--if-generation-match=42", uri)
