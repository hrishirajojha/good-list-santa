#!/usr/bin/env python3
"""
Backend API tests for the per-group quiz refactor.
Tests that old quiz endpoints are removed and new group-based quiz endpoints work correctly.
"""
import requests
import sys
from datetime import datetime

BASE_URL = "https://good-list-santa--3qdn0mcy.preview.emergentagent.com/api"

class QuizRefactorTester:
    def __init__(self):
        self.token = None
        self.user = None
        self.group_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.failures = []

    def log(self, msg):
        print(f"  {msg}")

    def test(self, name, fn):
        """Run a single test"""
        self.tests_run += 1
        print(f"\n🔍 Test {self.tests_run}: {name}")
        try:
            fn()
            self.tests_passed += 1
            print(f"✅ PASSED")
            return True
        except AssertionError as e:
            print(f"❌ FAILED: {e}")
            self.failures.append({"test": name, "error": str(e)})
            return False
        except Exception as e:
            print(f"❌ ERROR: {e}")
            self.failures.append({"test": name, "error": f"Exception: {e}"})
            return False

    def headers(self):
        h = {"Content-Type": "application/json"}
        if self.token:
            h["Authorization"] = f"Bearer {self.token}"
        return h

    def signin(self):
        """Sign in and get token"""
        def _test():
            email = f"test_quiz_{datetime.now().strftime('%H%M%S')}@test.com"
            r = requests.post(f"{BASE_URL}/auth/signin", 
                            json={"name": "Test Organiser", "email": email})
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "token" in data, "No token in response"
            assert "user" in data, "No user in response"
            self.token = data["token"]
            self.user = data["user"]
            self.log(f"Signed in as {self.user['name']}")
        self.test("Sign in", _test)

    def test_old_endpoints_removed(self):
        """Test that old quiz endpoints return 404 or 405"""
        def _test():
            # GET /api/quiz/questions should be gone
            r = requests.get(f"{BASE_URL}/quiz/questions", headers=self.headers())
            assert r.status_code in [404, 405], f"GET /quiz/questions should be 404/405, got {r.status_code}"
            self.log("GET /quiz/questions correctly returns 404/405")
            
            # GET /api/quiz/me should be gone
            r = requests.get(f"{BASE_URL}/quiz/me", headers=self.headers())
            assert r.status_code in [404, 405], f"GET /quiz/me should be 404/405, got {r.status_code}"
            self.log("GET /quiz/me correctly returns 404/405")
            
            # POST /api/quiz should be gone
            r = requests.post(f"{BASE_URL}/quiz", json={"answers": []}, headers=self.headers())
            assert r.status_code in [404, 405], f"POST /quiz should be 404/405, got {r.status_code}"
            self.log("POST /quiz correctly returns 404/405")
        
        self.test("Old quiz endpoints removed", _test)

    def test_examples_endpoint(self):
        """Test that GET /api/quiz/examples still works"""
        def _test():
            r = requests.get(f"{BASE_URL}/quiz/examples", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "questions" in data, "No questions in response"
            assert "pass_pct" in data, "No pass_pct in response"
            assert len(data["questions"]) == 6, f"Expected 6 example questions, got {len(data['questions'])}"
            assert data["pass_pct"] == 60, f"Expected pass_pct 60, got {data['pass_pct']}"
            self.log(f"Examples endpoint returns {len(data['questions'])} questions with {data['pass_pct']}% pass mark")
        
        self.test("GET /api/quiz/examples works", _test)

    def create_group(self):
        """Create a test group"""
        def _test():
            r = requests.post(f"{BASE_URL}/groups", 
                            json={
                                "name": "Test Quiz Group",
                                "budget": 1000,
                                "currency": "USD",
                                "exchange_date": "2025-12-25"
                            },
                            headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "id" in data, "No id in response"
            self.group_id = data["id"]
            self.log(f"Created group {self.group_id}")
        
        self.test("Create group", _test)

    def test_get_quiz_leader_no_quiz(self):
        """Test GET /api/groups/{id}/quiz for leader with no quiz"""
        def _test():
            r = requests.get(f"{BASE_URL}/groups/{self.group_id}/quiz", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["is_leader"] == True, "Should be leader"
            assert data["has_quiz"] == False, "Should have no quiz yet"
            assert data["quiz"] is None, "Quiz should be None"
            assert "example" in data, "Should have example"
            self.log("Leader sees no quiz initially")
        
        self.test("GET quiz for leader (no quiz)", _test)

    def test_save_quiz(self):
        """Test PUT /api/groups/{id}/quiz to save a quiz"""
        def _test():
            quiz_data = {
                "questions": [
                    {
                        "text": "Test question 1?",
                        "answers": [
                            {"text": "Nice answer", "score": 2},
                            {"text": "Meh answer", "score": 1},
                            {"text": "Naughty answer", "score": 0}
                        ]
                    },
                    {
                        "text": "Test question 2?",
                        "answers": [
                            {"text": "Good", "score": 2},
                            {"text": "Bad", "score": 0}
                        ]
                    },
                    {
                        "text": "Test question 3?",
                        "answers": [
                            {"text": "A", "score": 2},
                            {"text": "B", "score": 1},
                            {"text": "C", "score": 0}
                        ]
                    }
                ],
                "pass_pct": 60
            }
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz", 
                           json=quiz_data, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["ok"] == True, "Should return ok: true"
            assert "quiz" in data, "Should return quiz"
            assert len(data["quiz"]["questions"]) == 3, "Should have 3 questions"
            assert data["quiz"]["published"] == False, "Should not be published yet"
            assert data["quiz"]["locked"] == False, "Should not be locked yet"
            self.log("Quiz saved successfully")
        
        self.test("PUT quiz (save draft)", _test)

    def test_quiz_validation(self):
        """Test quiz validation rules"""
        def _test():
            # Too few questions
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz",
                           json={"questions": [{"text": "Q1", "answers": [{"text": "A", "score": 2}, {"text": "B", "score": 0}]}], "pass_pct": 60},
                           headers=self.headers())
            assert r.status_code == 400, f"Should reject <3 questions, got {r.status_code}"
            self.log("Correctly rejects quiz with <3 questions")
            
            # Too few answers
            r = requests.put(f"{BASE_URL}/groups/{self.group_id}/quiz",
                           json={"questions": [
                               {"text": "Q1", "answers": [{"text": "A", "score": 2}]},
                               {"text": "Q2", "answers": [{"text": "A", "score": 2}, {"text": "B", "score": 0}]},
                               {"text": "Q3", "answers": [{"text": "A", "score": 2}, {"text": "B", "score": 0}]}
                           ], "pass_pct": 60},
                           headers=self.headers())
            assert r.status_code == 400, f"Should reject <2 answers per question, got {r.status_code}"
            self.log("Correctly rejects question with <2 answers")
        
        self.test("Quiz validation", _test)

    def test_publish_quiz(self):
        """Test POST /api/groups/{id}/quiz/publish"""
        def _test():
            r = requests.post(f"{BASE_URL}/groups/{self.group_id}/quiz/publish", 
                            json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["ok"] == True, "Should return ok: true"
            assert data["quiz"]["published"] == True, "Quiz should be published"
            self.log("Quiz published successfully")
        
        self.test("POST quiz/publish", _test)

    def test_get_quiz_after_publish(self):
        """Test that leader sees published quiz"""
        def _test():
            r = requests.get(f"{BASE_URL}/groups/{self.group_id}/quiz", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["is_leader"] == True, "Should be leader"
            assert data["has_quiz"] == True, "Should have quiz"
            assert data["quiz"]["published"] == True, "Quiz should be published"
            self.log("Leader sees published quiz")
        
        self.test("GET quiz after publish (leader)", _test)

    def test_member_sees_published_quiz(self):
        """Test that a member can see the published quiz"""
        def _test():
            # Create a member account
            email = f"member_{datetime.now().strftime('%H%M%S')}@test.com"
            r = requests.post(f"{BASE_URL}/auth/signin", 
                            json={"name": "Test Member", "email": email})
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            member_token = r.json()["token"]
            
            # Join the group
            group_r = requests.get(f"{BASE_URL}/groups/{self.group_id}", 
                                 headers={"Authorization": f"Bearer {self.token}"})
            invite_code = group_r.json()["invite_code"]
            
            r = requests.post(f"{BASE_URL}/groups/join",
                            json={"code": invite_code},
                            headers={"Authorization": f"Bearer {member_token}"})
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            
            # Get quiz as member
            r = requests.get(f"{BASE_URL}/groups/{self.group_id}/quiz",
                           headers={"Authorization": f"Bearer {member_token}"})
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["is_leader"] == False, "Should not be leader"
            assert data["has_quiz"] == True, "Should have quiz"
            assert "quiz" in data, "Should have quiz data"
            # Member should not see scores
            for q in data["quiz"]["questions"]:
                for a in q["answers"]:
                    assert "score" not in a, "Member should not see answer scores"
            self.log("Member sees published quiz without scores")
        
        self.test("Member sees published quiz", _test)

    def test_leader_cannot_take_own_quiz(self):
        """Test that leader cannot submit their own quiz"""
        def _test():
            r = requests.post(f"{BASE_URL}/groups/{self.group_id}/quiz/submit",
                            json={"answers": ["id1", "id2", "id3"]},
                            headers=self.headers())
            assert r.status_code == 400, f"Should reject leader submission, got {r.status_code}"
            self.log("Leader correctly blocked from taking own quiz")
        
        self.test("Leader cannot take own quiz", _test)

    def test_santas_list(self):
        """Test GET /api/groups/{id}/santas-list"""
        def _test():
            r = requests.get(f"{BASE_URL}/groups/{self.group_id}/santas-list",
                           headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "group" in data, "Should have group"
            assert "good" in data, "Should have good list"
            assert "bad" in data, "Should have bad list"
            assert "quizmaster" in data, "Should have quizmaster list"
            assert "pending" in data, "Should have pending list"
            assert len(data["quizmaster"]) == 1, "Should have 1 quizmaster"
            assert data["quiz_published"] == True, "Quiz should be published"
            self.log(f"Santa's list: {len(data['good'])} good, {len(data['bad'])} bad, {len(data['quizmaster'])} quizmaster, {len(data['pending'])} pending")
        
        self.test("GET santas-list", _test)

    def test_draw_requires_published_quiz(self):
        """Test that draw requires published quiz"""
        def _test():
            # Create a new group without quiz
            r = requests.post(f"{BASE_URL}/groups", 
                            json={
                                "name": "No Quiz Group",
                                "budget": 1000,
                                "currency": "USD",
                                "exchange_date": "2025-12-25"
                            },
                            headers=self.headers())
            new_group_id = r.json()["id"]
            
            # Add members
            for i in range(3):
                email = f"member_draw_{i}_{datetime.now().strftime('%H%M%S')}@test.com"
                r = requests.post(f"{BASE_URL}/auth/signin", 
                                json={"name": f"Member {i}", "email": email})
                member_token = r.json()["token"]
                
                group_r = requests.get(f"{BASE_URL}/groups/{new_group_id}", 
                                     headers={"Authorization": f"Bearer {self.token}"})
                invite_code = group_r.json()["invite_code"]
                
                requests.post(f"{BASE_URL}/groups/join",
                            json={"code": invite_code},
                            headers={"Authorization": f"Bearer {member_token}"})
            
            # Try to draw without quiz
            r = requests.post(f"{BASE_URL}/groups/{new_group_id}/draw",
                            json={"force": False},
                            headers=self.headers())
            assert r.status_code == 409, f"Should reject draw without quiz, got {r.status_code}"
            assert "quiz" in r.json().get("detail", "").lower(), "Error should mention quiz"
            self.log("Draw correctly blocked when quiz not published")
        
        self.test("Draw requires published quiz", _test)

    def test_demo_has_quiz(self):
        """Test that POST /api/demo creates group with published quiz"""
        def _test():
            r = requests.post(f"{BASE_URL}/demo", json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["demo"] == True, "Should be demo group"
            assert data["quiz_published"] == True, "Demo should have published quiz"
            assert data["quiz_question_count"] == 6, "Demo should have 6 questions"
            assert data["quiz_pass_pct"] == 60, "Demo should have 60% pass mark"
            self.log(f"Demo group created with published quiz: {data['quiz_question_count']} questions")
        
        self.test("Demo has published quiz", _test)

    def test_overview_no_quiz_field(self):
        """Test that /api/me/overview no longer returns top-level quiz field"""
        def _test():
            r = requests.get(f"{BASE_URL}/me/overview", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert "quiz" not in data, "Overview should not have top-level quiz field"
            assert "user" in data, "Should have user"
            assert "group_count" in data, "Should have group_count"
            self.log("Overview correctly has no top-level quiz field")
        
        self.test("Overview has no quiz field", _test)

    def test_wishlist_claim_features(self):
        """Test new wishlist claim endpoints for Bad-list wishlist visibility"""
        def _test():
            # Create a demo group with draw
            r = requests.post(f"{BASE_URL}/demo", json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            demo_group_id = r.json()["id"]
            self.log(f"Created demo group {demo_group_id}")
            
            # Run the draw
            r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/draw",
                            json={"force": False}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            self.log("Draw completed")
            
            # Get my match
            r = requests.get(f"{BASE_URL}/groups/{demo_group_id}/my-match", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["drawn"] == True, "Should be drawn"
            assert "match" in data, "Should have match"
            
            match = data["match"]
            assert "wishlist" in match, "Match should have wishlist"
            assert "ideas" in match, "Match should have ideas"
            assert "claimed_wish_ids" in match, "Match should have claimed_wish_ids"
            assert "status" in match, "Match should have status"
            
            # Check wishlist visibility for BOTH good and bad status
            if match["status"] == "good":
                assert len(match["ideas"]) == 0, "Good list should have no ideas"
                self.log(f"Good list match: wishlist has {len(match['wishlist'])} items, no ideas")
            else:
                assert len(match["ideas"]) == 4, "Bad list should have 4 ideas"
                self.log(f"Bad list match: wishlist has {len(match['wishlist'])} items, {len(match['ideas'])} ideas")
            
            # Test claim functionality if wishlist has items
            if len(match["wishlist"]) > 0:
                wish_id = match["wishlist"][0]["id"]
                
                # Claim a wish
                r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/match/claim",
                                json={"wish_id": wish_id}, headers=self.headers())
                assert r.status_code == 200, f"Expected 200, got {r.status_code}"
                assert r.json()["claimed"] == True, "Should be claimed"
                self.log(f"Claimed wish {wish_id}")
                
                # Verify claim persists
                r = requests.get(f"{BASE_URL}/groups/{demo_group_id}/my-match", headers=self.headers())
                assert r.status_code == 200, f"Expected 200, got {r.status_code}"
                claimed_ids = r.json()["match"]["claimed_wish_ids"]
                assert wish_id in claimed_ids, "Wish should be in claimed list"
                self.log("Claim persisted correctly")
                
                # Unclaim the wish
                r = requests.delete(f"{BASE_URL}/groups/{demo_group_id}/match/claim/{wish_id}",
                                  headers=self.headers())
                assert r.status_code == 200, f"Expected 200, got {r.status_code}"
                assert r.json()["claimed"] == False, "Should be unclaimed"
                self.log(f"Unclaimed wish {wish_id}")
                
                # Verify unclaim persists
                r = requests.get(f"{BASE_URL}/groups/{demo_group_id}/my-match", headers=self.headers())
                assert r.status_code == 200, f"Expected 200, got {r.status_code}"
                claimed_ids = r.json()["match"]["claimed_wish_ids"]
                assert wish_id not in claimed_ids, "Wish should not be in claimed list"
                self.log("Unclaim persisted correctly")
                
                # Test claiming wrong wish (403)
                # Create another user's wish
                other_email = f"other_{datetime.now().strftime('%H%M%S')}@test.com"
                r = requests.post(f"{BASE_URL}/auth/signin", 
                                json={"name": "Other User", "email": other_email})
                other_token = r.json()["token"]
                
                r = requests.post(f"{BASE_URL}/wishlist",
                                json={"title": "Other's wish", "note": "Not for you"},
                                headers={"Authorization": f"Bearer {other_token}"})
                other_wish_id = r.json()["id"]
                
                # Try to claim other's wish
                r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/match/claim",
                                json={"wish_id": other_wish_id}, headers=self.headers())
                assert r.status_code == 403, f"Should reject wrong wish with 403, got {r.status_code}"
                self.log("Correctly rejected claim of non-match wish with 403")
                
                # Test claiming non-existent wish (404)
                r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/match/claim",
                                json={"wish_id": "fake-wish-id"}, headers=self.headers())
                assert r.status_code == 404, f"Should reject non-existent wish with 404, got {r.status_code}"
                self.log("Correctly rejected non-existent wish with 404")
            else:
                self.log("No wishlist items to test claim functionality")
        
        self.test("Wishlist claim features (Bad-list visibility)", _test)

    def test_gift_opened_endpoint(self):
        """Test POST /api/groups/{id}/gift-opened and match.opened field"""
        def _test():
            # Create a demo group with draw - use existing demo if already created
            r = requests.post(f"{BASE_URL}/demo", json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            demo_group_id = r.json()["id"]
            self.log(f"Using demo group {demo_group_id}")
            
            # Check if already drawn
            r = requests.get(f"{BASE_URL}/groups/{demo_group_id}",headers=self.headers())
            already_drawn = r.json().get("drawn", False)
            
            if not already_drawn:
                # Run the draw
                r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/draw",
                                json={"force": False}, headers=self.headers())
                assert r.status_code == 200, f"Expected 200, got {r.status_code}"
                self.log("Draw completed")
            else:
                self.log("Demo already drawn")
            
            # Get my match - should have opened field
            r = requests.get(f"{BASE_URL}/groups/{demo_group_id}/my-match", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["drawn"] == True, "Should be drawn"
            assert "match" in data, "Should have match"
            assert "opened" in data["match"], "Match should have opened field"
            initial_opened = data["match"]["opened"]
            self.log(f"Gift initially opened={initial_opened}")
            
            # Mark gift as opened
            r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/gift-opened",
                            json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            assert r.json()["ok"] == True, "Should return ok: true"
            assert r.json()["opened"] == True, "Should return opened: true"
            self.log("Gift marked as opened")
            
            # Get my match again - should have opened=true now
            r = requests.get(f"{BASE_URL}/groups/{demo_group_id}/my-match", headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            data = r.json()
            assert data["match"]["opened"] == True, "Gift should be opened now"
            self.log("Gift opened status persisted correctly")
            
            # Call gift-opened again - should be idempotent
            r = requests.post(f"{BASE_URL}/groups/{demo_group_id}/gift-opened",
                            json={}, headers=self.headers())
            assert r.status_code == 200, f"Expected 200, got {r.status_code}"
            self.log("Gift-opened endpoint is idempotent")
        
        self.test("Gift opened endpoint", _test)

    def run_all(self):
        """Run all tests"""
        print("=" * 60)
        print("BACKEND API TESTS - Quiz Refactor")
        print("=" * 60)
        
        self.signin()
        if not self.token:
            print("\n❌ Cannot proceed without authentication")
            return 1
        
        self.test_old_endpoints_removed()
        self.test_examples_endpoint()
        self.create_group()
        
        if self.group_id:
            self.test_get_quiz_leader_no_quiz()
            self.test_save_quiz()
            self.test_quiz_validation()
            self.test_publish_quiz()
            self.test_get_quiz_after_publish()
            self.test_member_sees_published_quiz()
            self.test_leader_cannot_take_own_quiz()
            self.test_santas_list()
        
        self.test_draw_requires_published_quiz()
        self.test_demo_has_quiz()
        self.test_overview_no_quiz_field()
        self.test_wishlist_claim_features()
        self.test_gift_opened_endpoint()
        
        print("\n" + "=" * 60)
        print(f"RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        print("=" * 60)
        
        if self.failures:
            print("\n❌ FAILURES:")
            for f in self.failures:
                print(f"  - {f['test']}: {f['error']}")
        
        return 0 if self.tests_passed == self.tests_run else 1

if __name__ == "__main__":
    tester = QuizRefactorTester()
    sys.exit(tester.run_all())
