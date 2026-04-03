# Bugfix Requirements Document

## Introduction

The coding profile feature is currently non-functional. When a new user creates an account, the system should ask for their competitive programming handles/URLs (LeetCode, CodeChef, Codeforces) and instantly fetch user details from those platforms. Currently, this functionality is completely missing - there is no UI to collect handles during registration, no backend API endpoints to fetch platform data, and no integration with external platform APIs.

The User model has `codingProfiles` schema fields defined, and the Profile component can display this data, but there is no mechanism to populate these fields during or after registration.

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN a new user completes the registration form THEN the system does not ask for coding platform handles (LeetCode, CodeChef, Codeforces)

1.2 WHEN a user's account is created THEN the `codingProfiles` fields remain empty/null with no data fetched from external platforms

1.3 WHEN a user views their profile page THEN coding profile sections display empty or undefined data

1.4 WHEN the backend receives registration requests THEN there is no API endpoint to fetch data from LeetCode, CodeChef, or Codeforces APIs

### Expected Behavior (Correct)

2.1 WHEN a new user completes the registration form THEN the system SHALL present an additional step asking for their LeetCode, CodeChef, and Codeforces usernames/handles

2.2 WHEN a user provides valid platform handles THEN the system SHALL immediately fetch user statistics (problems solved, rating, rank, etc.) from each platform's public API

2.3 WHEN platform data is successfully fetched THEN the system SHALL populate the user's `codingProfiles` fields in the database with the retrieved data

2.4 WHEN a user views their profile page after registration THEN coding profile sections SHALL display the fetched data (username, problems solved, rating, rank, stars, etc.)

2.5 WHEN a platform API request fails or a username is invalid THEN the system SHALL display an appropriate error message and allow the user to skip or retry

### Unchanged Behavior (Regression Prevention)

3.1 WHEN a user completes registration without providing coding platform handles THEN the system SHALL CONTINUE TO create the user account successfully with empty `codingProfiles` fields

3.2 WHEN existing users log in THEN the system SHALL CONTINUE TO display their existing profile data without modification

3.3 WHEN users update other profile fields (name, skills, interests) THEN the system SHALL CONTINUE TO save those updates correctly

3.4 WHEN the Profile component renders THEN the system SHALL CONTINUE TO display all other user information (XP, streak, badges, skills) correctly
