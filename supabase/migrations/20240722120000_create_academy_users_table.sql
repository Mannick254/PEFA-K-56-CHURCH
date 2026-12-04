
CREATE TABLE IF NOT EXISTS public.academy_users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    role TEXT CHECK (role IN ('admin', 'teacher', 'student')) NOT NULL,
    full_name TEXT,
    email TEXT UNIQUE,
    admission_no TEXT UNIQUE,
    staff_id TEXT UNIQUE,
    subject_specialty TEXT,
    class_name TEXT,
    is_active BOOLEAN DEFAULT true,
    parent_contact TEXT,
    total_billed NUMERIC DEFAULT 0,
    total_paid NUMERIC DEFAULT 0,
    balance NUMERIC GENERATED ALWAYS AS (total_billed - total_paid) STORED,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Function to handle new user inserts
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.academy_users (id, role, full_name, email)
    VALUES (
        NEW.id,
        NEW.raw_user_meta_data->>'role',
        NEW.raw_user_meta_data->>'full_name',
        NEW.email
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to call the function on new user signup
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Policy: Allow users to read their own profile
CREATE POLICY "Allow users to read their own profile"
ON public.academy_users
FOR SELECT USING (auth.uid() = id);

-- Policy: Allow admins to manage all profiles
CREATE POLICY "Allow admins to manage all profiles"
ON public.academy_users
FOR ALL USING (
    (SELECT role FROM public.academy_users WHERE id = auth.uid()) = 'admin'
);

-- Enable RLS
ALTER TABLE public.academy_users ENABLE ROW LEVEL SECURITY;

-- RPC function to delete a user
CREATE OR REPLACE FUNCTION delete_user_by_id(user_id_to_delete UUID)
RETURNS VOID AS $$
BEGIN
    -- Check if the calling user is an admin
    IF (SELECT role FROM public.academy_users WHERE id = auth.uid()) != 'admin' THEN
        RAISE EXCEPTION 'Only admins can delete users.';
    END IF;

    DELETE FROM auth.users WHERE id = user_id_to_delete;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
